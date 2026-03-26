const express = require("express");

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({
    ok: true,
    service: "spfpay-app",
    time: new Date().toISOString(),
  });
});

app.get("/", (_req, res) => {
  res.status(200).send("SPFPay backend is running");
});

app.listen(port, () => {
  console.log(`SPFPay app listening on port ${port}`);
});
