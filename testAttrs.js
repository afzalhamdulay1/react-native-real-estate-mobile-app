async function run() {
  try {
    const res = await fetch("https://cloud.appwrite.io/v1/databases/67bfa5c10038c61e49d6/collections/67bfa74b00355fbd627d/attributes", {
      headers: {
        "x-appwrite-project": "67bfa0b60014c19ea0da",
        "content-type": "application/json"
      }
    });
    const json = await res.json();
    console.log(JSON.stringify(json.attributes.map(a => a.key), null, 2));
  } catch (e) {
    console.error(e);
  }
}
run();
