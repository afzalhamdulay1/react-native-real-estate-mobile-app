async function run() {
  try {
    const res = await fetch("https://cloud.appwrite.io/v1/databases/67bfa5c10038c61e49d6/collections/67bfa6d3002386f973c1/documents", {
      headers: {
        "x-appwrite-project": "67bfa0b60014c19ea0da",
        "content-type": "application/json"
      }
    });
    const json = await res.json();
    console.log("Keys in review document:", Object.keys(json.documents[0]));
    console.log("Content of review document:", JSON.stringify(json.documents[0], null, 2));
  } catch (e) {
    console.error(e);
  }
}
run();
