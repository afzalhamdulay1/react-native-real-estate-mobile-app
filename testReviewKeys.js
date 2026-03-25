async function run() {
  try {
    const res = await fetch("https://cloud.appwrite.io/v1/databases/67bfa5c10038c61e49d6/collections/67bfa6d3002386f973c1/documents", {
      headers: {
        "x-appwrite-project": "67bfa0b60014c19ea0da",
        "content-type": "application/json"
      }
    });
    const json = await res.json();
    const doc = json.documents[0];
    console.log("KEYS:", Object.keys(doc).join(", "));
    console.log("REVIEW_VAL:", doc.review);
    console.log("RATING_VAL:", doc.rating);
  } catch (e) {
    console.error(e);
  }
}
run();
