/** A minimal local stand-in for Razorpay's API, for tests only. Run: node tests/razorpay-stand-in.mjs */
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";

createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const ok = req.headers.authorization === `Basic ${Buffer.from("rzp_test_standin:standin_secret").toString("base64")}`;
    const input = JSON.parse(body || "{}");
    const refund = /^\/payments\/[\w-]+\/refund$/.test(req.url);
    const valid = ok && Number.isInteger(input.amount) && input.amount >= 100 && (refund || (req.url === "/orders" && input.currency === "INR"));
    res.writeHead(valid ? 200 : 400, { "content-type": "application/json" });
    res.end(JSON.stringify(valid ? (refund ? { id: `rfnd_${randomUUID().slice(0, 12)}`, status: "processed" } : { id: `order_${randomUUID().slice(0, 12)}` }) : { error: "bad request" }));
  });
}).listen(3199, "127.0.0.1");
