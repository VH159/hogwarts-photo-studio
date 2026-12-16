
const express = require("express");
const multer = require("multer");
const QRCode = require("qrcode");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;

const uploadDir = path.join(__dirname, "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

app.use(express.static(path.join(__dirname, "public")));

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    cb(null, crypto.randomUUID() + ".png");
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    cb(null, file.mimetype === "image/png");
  }
});

app.post("/api/photos", upload.single("photo"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: "Please upload a PNG image."
      });
    }

    const baseUrl = process.env.PUBLIC_URL ||
      `${req.protocol}://${req.get("host")}`;

    const photoUrl =
      `${baseUrl}/uploads/${req.file.filename}`;

    const qr = await QRCode.toDataURL(photoUrl);

    res.json({
      success: true,
      photoUrl,
      qr
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Could not create sharing link."
    });
  }
});

app.use("/uploads", express.static(uploadDir, {
  dotfiles: "deny",
  index: false
}));

app.listen(PORT, () => {
  console.log(`PIXEL POP running at http://localhost:${PORT}`);
});
