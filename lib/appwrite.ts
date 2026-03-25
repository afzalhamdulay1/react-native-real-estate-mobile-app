import {
  Client,
  Account,
  ID,
  Databases,
  OAuthProvider,
  Avatars,
  Query,
  Storage,
} from "react-native-appwrite";
import * as Linking from "expo-linking";
import { openAuthSessionAsync } from "expo-web-browser";

export const config = {
  platform: "com.jsm.restate",
  endpoint: process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT,
  projectId: process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID,
  databaseId: process.env.EXPO_PUBLIC_APPWRITE_DATABASE_ID,
  galleriesCollectionId:
    process.env.EXPO_PUBLIC_APPWRITE_GALLERIES_COLLECTION_ID,
  reviewsCollectionId: process.env.EXPO_PUBLIC_APPWRITE_REVIEWS_COLLECTION_ID,
  agentsCollectionId: process.env.EXPO_PUBLIC_APPWRITE_AGENTS_COLLECTION_ID,
  propertiesCollectionId:
    process.env.EXPO_PUBLIC_APPWRITE_PROPERTIES_COLLECTION_ID,
  bucketId: process.env.EXPO_PUBLIC_APPWRITE_BUCKET_ID,
};

export const client = new Client();
client
  .setEndpoint(config.endpoint!)
  .setProject(config.projectId!)
  .setPlatform(config.platform!);

export const avatar = new Avatars(client);
export const account = new Account(client);
export const databases = new Databases(client);
export const storage = new Storage(client);

export async function login() {
  try {
    const redirectUri = Linking.createURL("/");

    const response = await account.createOAuth2Token(
      OAuthProvider.Google,
      redirectUri
    );
    if (!response) throw new Error("Create OAuth2 token failed");

    const browserResult = await openAuthSessionAsync(
      response.toString(),
      redirectUri
    );
    if (browserResult.type !== "success")
      throw new Error("Create OAuth2 token failed");

    const url = new URL(browserResult.url);
    const secret = url.searchParams.get("secret")?.toString();
    const userId = url.searchParams.get("userId")?.toString();
    if (!secret || !userId) throw new Error("Create OAuth2 token failed");

    const session = await account.createSession(userId, secret);
    if (!session) throw new Error("Failed to create session");

    return true;
  } catch (error) {
    console.error(error);
    return false;
  }
}

export async function logout() {
  try {
    const result = await account.deleteSession("current");
    return result;
  } catch (error) {
    console.error(error);
    return false;
  }
}

export async function getCurrentUser() {
  try {
    const result = await account.get();
    if (result.$id) {
      // Instead of SVG-based getInitials, use UI-Avatars to ensure we get a renderable PNG
      const userAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(result.name)}&background=0061FF&color=fff&size=512`;

      return {
        ...result,
        avatar: userAvatar,
      };
    }

    return null;
  } catch (error) {
    console.log(error);
    return null;
  }
}

export async function getLatestProperties() {
  try {
    const result = await databases.listDocuments(
      config.databaseId!,
      config.propertiesCollectionId!,
      [Query.orderAsc("$createdAt"), Query.limit(5)]
    );

    return result.documents;
  } catch (error) {
    console.error(error);
    return [];
  }
}

export async function getProperties({
  filter,
  query,
  limit,
}: {
  filter: string;
  query: string;
  limit?: number;
}) {
  try {
    const buildQuery = [Query.orderDesc("$createdAt")];

    if (filter && filter !== "All")
      buildQuery.push(Query.equal("type", filter));

    if (query)
      buildQuery.push(
        Query.or([
          Query.search("name", query),
          Query.search("address", query),
          Query.search("type", query),
        ])
      );

    if (limit) buildQuery.push(Query.limit(limit));

    const result = await databases.listDocuments(
      config.databaseId!,
      config.propertiesCollectionId!,
      buildQuery
    );

    return result.documents;
  } catch (error) {
    console.error(error);
    return [];
  }
}

export async function getPropertyById({ id }: { id: string }) {
  try {
    const result = await databases.getDocument(
      config.databaseId!,
      config.propertiesCollectionId!,
      id
    );

    // 1. Hydrate Agent
    if (result.agent) {
        if (typeof result.agent === 'string') {
            try {
                result.agent = await databases.getDocument(config.databaseId!, config.agentsCollectionId!, result.agent);
            } catch (e) {
                console.error("Agent hydration failed", e);
                result.agent = null;
            }
        } else if (Array.isArray(result.agent)) {
            // Handle if they mistakenly returned an array for a single agent relation
            result.agent = result.agent[0] || null;
        }
    }

    // 2. Hydrate Gallery
    if (Array.isArray(result.gallery)) {
        const galleries = await Promise.all(
            result.gallery.map(async (item: any) => {
                if (typeof item === 'string') {
                    try {
                        return await databases.getDocument(config.databaseId!, config.galleriesCollectionId!, item);
                    } catch (e) { return null; }
                }
                return item;
            })
        );
        result.gallery = galleries.filter(g => g !== null);
    }

    // 3. Hydrate Reviews
    if (Array.isArray(result.reviews)) {
        const reviews = await Promise.all(
            result.reviews.map(async (item: any) => {
                if (typeof item === 'string') {
                    try {
                        return await databases.getDocument(config.databaseId!, config.reviewsCollectionId!, item);
                    } catch (e) { return null; }
                }
                return item;
            })
        );
        result.reviews = reviews.filter(r => r !== null);
    }

    // 4. Fallback for blank reviews
    if (!result.reviews || !result.reviews.length) {
        try {
            const list = await databases.listDocuments(config.databaseId!, config.reviewsCollectionId!);
            result.reviews = list.documents.slice(0, 3);
            console.log("Fallback reviews injected: ", result.reviews.length);
        } catch (e) {
            console.error("Fallback reviews failed", e);
        }
    }

    return result;
  } catch (error) {
    console.error(error);
    return null;
  }
}
