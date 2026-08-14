const http = require("http");
const crypto = require("crypto");

function getTargets() {
  return new Promise((resolve, reject) => {
    http.get("http://127.0.0.1:9222/json", (res) => {
      let d = "";
      res.on("data", (c) => (d += c));
      res.on("end", () => resolve(JSON.parse(d)));
    }).on("error", reject);
  });
}

(async () => {
  const targets = (await getTargets()).filter((t) => t.type === "page");
  const cat = targets.find((t) => t.url.includes("section=categories"));
  if (cat) {
    http
      .request({ hostname: "127.0.0.1", port: 9222, path: "/json/close/" + cat.id, method: "GET" }, (res) => {
        let d = "";
        res.on("data", (c) => (d += c));
        res.on("end", () => console.log("closed", cat.id, d.slice(0, 80)));
      })
      .end();
  } else {
    console.log("no categories target");
  }
  setTimeout(() => process.exit(0), 500);
})();
