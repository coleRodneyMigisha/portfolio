// JavaScript runs in a sandboxed worker. Press Run (or Ctrl+Enter).
const visitors = ["you", "me", "everyone"];
for (const v of visitors) console.log("Hello,", v);
console.log("sum of 0..9 =", Array.from({ length: 10 }, (_, i) => i).reduce((a, b) => a + b));
console.log({ battery: 18, action: "warn" });
