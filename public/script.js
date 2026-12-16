
const camera = document.getElementById("camera");
const placeholder = document.getElementById("cameraPlaceholder");
const countdown = document.getElementById("countdown");
const statusText = document.getElementById("status");

const startButton = document.getElementById("startCamera");
const captureButton = document.getElementById("capture");
const downloadButton = document.getElementById("download");
const shareButton = document.getElementById("share");

const filterSelect = document.getElementById("filter");
const frameSelect = document.getElementById("frame");

const stripCanvas = document.getElementById("stripCanvas");
const ctx = stripCanvas.getContext("2d");

const stickerLayer = document.getElementById("stickerLayer");
const stickerStatus = document.getElementById("stickerStatus");
const removeStickerButton = document.getElementById("removeSticker");
const clearStickersButton = document.getElementById("clearStickers");
const rotateLeftButton = document.getElementById("rotateLeft");
const rotateRightButton = document.getElementById("rotateRight");
const shrinkStickerButton = document.getElementById("shrinkSticker");
const growStickerButton = document.getElementById("growSticker");

const stickerImageCache = new Map();

function getStickerImage(filename) {
  if (!stickerImageCache.has(filename)) {
    const image = new Image();
    image.src = `stickers/${filename}`;
    stickerImageCache.set(filename, image);
  }
  return stickerImageCache.get(filename);
}


let stream = null;
let capturedPhotos = [];
let stickers = [];
let selectedStickerId = null;
let nextStickerId = 1;
let isCapturing = false;
let isDragging = false;
let dragOffset = { x: 0, y: 0 };

const filterSettings = {
  none: "none",
  vintage: "sepia(0.65) contrast(1.1) saturate(1.2)",
  bw: "grayscale(1) contrast(1.2)",
  pink: "sepia(0.2) saturate(1.8) hue-rotate(300deg)",
  cool: "saturate(1.1) hue-rotate(15deg) brightness(1.05)",
  golden: "sepia(0.35) saturate(1.5) contrast(1.08)",
  forest: "sepia(0.2) hue-rotate(65deg) saturate(1.3) contrast(1.1)",
  moonlight: "hue-rotate(190deg) saturate(0.8) brightness(0.85)",
  dream: "brightness(1.12) saturate(1.35) contrast(0.9)"
};

const frames = {
  parchment: {
    background: "#e8d4a6",
    ink: "#573b25",
    title: "THE ENCHANTED ARCHIVE",
    subtitle: "A MEMORY FROM THE WIZARDING WORLD",
    decoration: "✦  ✧  ✦"
  },
  hogwarts: {
    background: "#d8c18c",
    ink: "#34243e",
    title: "HOGWARTS",
    subtitle: "SCHOOL OF WITCHCRAFT & WIZARDRY",
    decoration: "✦  ⚜  ✦"
  },
  gryffindor: {
    background: "#a9363d",
    ink: "#ffe4a3",
    title: "BRAVE HEART",
    subtitle: "COURAGE · BRAVERY · ADVENTURE",
    decoration: "✦  ♌  ✦"
  },
  slytherin: {
    background: "#285b4b",
    ink: "#e5d7a6",
    title: "SERPENT'S SECRET",
    subtitle: "AMBITION · WISDOM · CUNNING",
    decoration: "✦  ♜  ✦"
  },
  ravenclaw: {
    background: "#304b77",
    ink: "#e7d7aa",
    title: "WISDOM & WONDER",
    subtitle: "KNOWLEDGE · CREATIVITY · WIT",
    decoration: "✦  ♜  ✦"
  },
  hufflepuff: {
    background: "#d5aa43",
    ink: "#392c20",
    title: "A KIND HEART",
    subtitle: "PATIENCE · LOYALTY · FAIRNESS",
    decoration: "✦  ♡  ✦"
  },
  moon: {
    background: "#292b52",
    ink: "#e6d9ff",
    title: "MOONLIGHT MAGIC",
    subtitle: "UNDER A THOUSAND STARS",
    decoration: "☾  ✧  ☽"
  },
  dark: {
    background: "#302b32",
    ink: "#d8bd8a",
    title: "DARK ACADEMIA",
    subtitle: "SECRETS BETWEEN THE PAGES",
    decoration: "✦  ☾  ✦"
  },
  pink: {
    background: "#e9a9c9",
    ink: "#713b65",
    title: "LOVE POTION",
    subtitle: "A LITTLE SPELL CALLED LOVE",
    decoration: "♡  ✦  ♡"
  },
  classic: {
    background: "#fff8e8",
    ink: "#584536",
    title: "MAGICAL MEMORIES",
    subtitle: "A MOMENT TO REMEMBER",
    decoration: "✦  ✧  ✦"
  }
};

// ------------------------------
// 1. CAMERA
// ------------------------------

function updateLiveFilter() {
  camera.style.filter = filterSettings[filterSelect.value] || "none";
}

filterSelect.addEventListener("change", () => {
  updateLiveFilter();

  statusText.textContent =
    "Your magical filter has been applied!";

  // Existing captured photos are not changed.
  // The new filter applies to the next photos.
});

startButton.addEventListener("click", async () => {
  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Camera requires HTTPS or localhost.");
    }

    startButton.disabled = true;
    statusText.textContent = "Opening the magical camera...";

    stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "user",
        width: { ideal: 1280 },
        height: { ideal: 960 }
      },
      audio: false
    });

    camera.srcObject = stream;
    await camera.play();

    camera.style.display = "block";
    placeholder.style.display = "none";

    updateLiveFilter();

    captureButton.disabled = false;
    startButton.textContent = "CAMERA READY";
    statusText.textContent = "Your camera is ready. Let the magic begin!";

  } catch (error) {
    console.error(error);
    statusText.textContent = error.message || "Unable to access camera.";
    startButton.disabled = false;
  }
});

// ------------------------------
// 2. COUNTDOWN
// ------------------------------

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runCountdown() {
  for (let i = 3; i >= 1; i--) {
    countdown.textContent = i;
    await sleep(1000);
  }

  countdown.textContent = "✦";
  await sleep(300);
  countdown.textContent = "";
}

// ------------------------------
// 3. CAPTURE PHOTO
// ------------------------------

function takePhoto() {
  const canvas = document.createElement("canvas");

  canvas.width = camera.videoWidth;
  canvas.height = camera.videoHeight;

  const photoContext = canvas.getContext("2d");

  const selectedFilter = filterSelect.value;

  photoContext.translate(canvas.width, 0);
  photoContext.scale(-1, 1);

  photoContext.filter = filterSettings[selectedFilter] || "none";

  photoContext.drawImage(
    camera,
    0,
    0,
    canvas.width,
    canvas.height
  );

  photoContext.filter = "none";

  return canvas;
}

// ------------------------------
// 4. TAKE FOUR PHOTOS
// ------------------------------

captureButton.addEventListener("click", async () => {
  if (!stream || isCapturing) return;

  isCapturing = true;
  captureButton.disabled = true;
  downloadButton.disabled = true;
  shareButton.disabled = true;

  capturedPhotos = [];

  document.getElementById("shareArea").hidden = true;
  stripCanvas.style.display = "none";
  stickerLayer.style.display = "none";

  document.getElementById("emptyStrip").style.display = "block";

  try {
    for (let i = 0; i < 4; i++) {
      statusText.textContent = `PHOTO ${i + 1} / 4 — GET READY!`;

      await runCountdown();

      capturedPhotos.push(takePhoto());

      statusText.textContent = `PHOTO ${i + 1} / 4 — CAPTURED!`;
      await sleep(700);
    }

    createPhotoStrip();

    statusText.textContent = "Your magical photo strip is ready!";

    downloadButton.disabled = false;
    shareButton.disabled = false;

  } catch (error) {
    console.error(error);
    statusText.textContent = "Something went wrong. Try again!";
  } finally {
    isCapturing = false;
    captureButton.disabled = false;
  }
});

// ------------------------------
// 5. DRAW PHOTO STRIP
// ------------------------------


function drawFrameDecoration(frame, width, height) {
  // Outer border
  ctx.strokeStyle = frame.ink;
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, width - 24, height - 24);

  // Inner border
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 3;
  ctx.strokeRect(25, 25, width - 50, height - 50);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = frame.ink;

  // Decorative symbols
  ctx.font = "38px Georgia";
  ctx.fillText(frame.decoration, width / 2, 1615);

  // Main title
  ctx.font = "bold 34px Georgia";
  ctx.fillText(frame.title, width / 2, 1670);

  // Subtitle
  ctx.font = "20px Georgia";
  ctx.fillText(frame.subtitle, width / 2, 1720);

  // Date
  ctx.font = "18px Georgia";
  ctx.fillText(
    new Date().toLocaleDateString(),
    width / 2,
    1760
  );
}


function createPhotoStrip(updateLayer = true) {
  const width = 600;
  const height = 1800;

  stripCanvas.width = width;
  stripCanvas.height = height;

  const frame = frames[frameSelect.value] || frames.parchment;

  ctx.clearRect(0, 0, width, height);

  // Frame background
  ctx.fillStyle = frame.background;
  ctx.fillRect(0, 0, width, height);

  const margin = 42;
  const photoWidth = width - margin * 2;
  const photoHeight = 355;
  const gap = 18;
  const startY = 50;

  capturedPhotos.forEach((photo, index) => {
    const y = startY + index * (photoHeight + gap);

    ctx.fillStyle = "#fff9e9";
    ctx.fillRect(
      margin - 7,
      y - 7,
      photoWidth + 14,
      photoHeight + 14
    );

    const sourceRatio = photo.width / photo.height;
    const targetRatio = photoWidth / photoHeight;

    let sx = 0;
    let sy = 0;
    let sw = photo.width;
    let sh = photo.height;

    if (sourceRatio > targetRatio) {
      sw = photo.height * targetRatio;
      sx = (photo.width - sw) / 2;
    } else {
      sh = photo.width / targetRatio;
      sy = (photo.height - sh) / 2;
    }

    ctx.drawImage(
      photo,
      sx, sy, sw, sh,
      margin, y, photoWidth, photoHeight
    );
  });

  drawFrameDecoration(frame, width, height);

  // Draw the actual transparent pixel-art PNGs onto the export canvas.
  stickers.forEach(sticker => {
    const image = getStickerImage(sticker.file);
    if (!image.complete || !image.naturalWidth) return;

    ctx.save();
    ctx.translate(sticker.x * width, sticker.y * height);
    ctx.rotate(sticker.rotation || 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      image,
      -sticker.size / 2,
      -sticker.size / 2,
      sticker.size,
      sticker.size
    );
    ctx.restore();
  });

  stripCanvas.style.display = "block";
  document.getElementById("emptyStrip").style.display = "none";

  if (updateLayer) renderStickerLayer();
}

// ------------------------------
// 6. STICKER SYSTEM
// ------------------------------

async function addSticker(file, label) {
  const image = getStickerImage(file);

  try {
    if (!image.complete || !image.naturalWidth) {
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error(`Could not load ${file}`));
      });
    }
  } catch (error) {
    console.error(error);
    statusText.textContent = `Could not load sticker: ${label}`;
    return;
  }

  const sticker = {
    id: nextStickerId++,
    file,
    label,
    x: 0.5,
    y: 0.5,
    size: 132,
    rotation: 0
  };

  // Offset newly-added stickers so they do not stack in one spot.
  sticker.x = 0.30 + (stickers.length % 5) * 0.10;
  sticker.y = 0.18 + (stickers.length % 6) * 0.11;

  stickers.push(sticker);
  selectedStickerId = sticker.id;

  renderStickerLayer();
  updateStickerStatus();
  refreshStripIfReady();
}

document.querySelectorAll(".sticker").forEach(button => {
  button.addEventListener("click", () => {
    addSticker(button.dataset.sticker, button.dataset.label || "Pixel sticker");
  });
});

function renderStickerLayer() {
  stickerLayer.innerHTML = "";

  if (capturedPhotos.length !== 4) {
    stickerLayer.style.display = "none";
    return;
  }

  stickerLayer.style.display = "block";

  stickers.forEach(sticker => {
    const element = document.createElement("button");
    const image = document.createElement("img");

    element.className = "placed-sticker";
    element.type = "button";
    element.dataset.id = sticker.id;
    element.setAttribute("aria-label", sticker.label);

    image.src = `stickers/${sticker.file}`;
    image.alt = sticker.label;
    image.draggable = false;
    element.appendChild(image);

    element.style.left = `${sticker.x * 100}%`;
    element.style.top = `${sticker.y * 100}%`;
    element.style.width = `${sticker.size / 3}px`;
    element.style.height = `${sticker.size / 3}px`;
    element.style.transform =
      `translate(-50%, -50%) rotate(${sticker.rotation}rad)`;

    if (sticker.id === selectedStickerId) {
      element.classList.add("selected");
    }

    element.addEventListener("pointerdown", event => {
      event.preventDefault();
      event.stopPropagation();

      selectedStickerId = sticker.id;
      isDragging = true;

      const rect = element.getBoundingClientRect();
      dragOffset.x = event.clientX - (rect.left + rect.width / 2);
      dragOffset.y = event.clientY - (rect.top + rect.height / 2);

      element.setPointerCapture(event.pointerId);

      stickerLayer.querySelectorAll(".placed-sticker").forEach(item => {
        item.classList.toggle(
          "selected",
          Number(item.dataset.id) === selectedStickerId
        );
      });

      updateStickerStatus();
    });

    element.addEventListener("pointermove", event => {
      if (!isDragging || selectedStickerId !== sticker.id) return;

      const layerRect = stickerLayer.getBoundingClientRect();

      sticker.x = Math.max(0.04, Math.min(
        0.96,
        (event.clientX - layerRect.left - dragOffset.x) / layerRect.width
      ));

      sticker.y = Math.max(0.02, Math.min(
        0.98,
        (event.clientY - layerRect.top - dragOffset.y) / layerRect.height
      ));

      element.style.left = `${sticker.x * 100}%`;
      element.style.top = `${sticker.y * 100}%`;
      createPhotoStrip(false);
    });

    element.addEventListener("pointerup", () => {
      isDragging = false;
      renderStickerLayer();
    });

    element.addEventListener("pointercancel", () => {
      isDragging = false;
      renderStickerLayer();
    });

    stickerLayer.appendChild(element);
  });

  updateStickerControls();
}

function updateStickerControls() {
  const hasSelection = stickers.some(item => item.id === selectedStickerId);

  removeStickerButton.disabled = !hasSelection;
  rotateLeftButton.disabled = !hasSelection;
  rotateRightButton.disabled = !hasSelection;
  shrinkStickerButton.disabled = !hasSelection;
  growStickerButton.disabled = !hasSelection;
}

function updateStickerStatus() {
  const selected = stickers.find(item => item.id === selectedStickerId);

  if (selected) {
    stickerStatus.textContent =
      `Selected: ${selected.label} · Drag to move, use buttons to resize or rotate.`;
  } else {
    stickerStatus.textContent = "No sticker selected.";
  }

  updateStickerControls();
}

function updateSelectedSticker(change) {
  const selected = stickers.find(item => item.id === selectedStickerId);
  if (!selected) return;

  change(selected);
  renderStickerLayer();
  updateStickerStatus();
  refreshStripIfReady();
}

rotateLeftButton.addEventListener("click", () => {
  updateSelectedSticker(sticker => {
    sticker.rotation -= Math.PI / 12;
  });
});

rotateRightButton.addEventListener("click", () => {
  updateSelectedSticker(sticker => {
    sticker.rotation += Math.PI / 12;
  });
});

shrinkStickerButton.addEventListener("click", () => {
  updateSelectedSticker(sticker => {
    sticker.size = Math.max(48, sticker.size - 18);
  });
});

growStickerButton.addEventListener("click", () => {
  updateSelectedSticker(sticker => {
    sticker.size = Math.min(300, sticker.size + 18);
  });
});

removeStickerButton.addEventListener("click", () => {
  if (selectedStickerId === null) return;

  stickers = stickers.filter(sticker => sticker.id !== selectedStickerId);
  selectedStickerId = null;

  renderStickerLayer();
  updateStickerStatus();
  refreshStripIfReady();
});

clearStickersButton.addEventListener("click", () => {
  stickers = [];
  selectedStickerId = null;

  renderStickerLayer();
  updateStickerStatus();
  refreshStripIfReady();
});

function refreshStripIfReady() {
  if (capturedPhotos.length === 4) {
    createPhotoStrip();
  }
}

removeStickerButton.addEventListener("click", () => {
  if (selectedStickerId === null) return;

  stickers = stickers.filter(
    sticker => sticker.id !== selectedStickerId
  );

  selectedStickerId = null;

  renderStickerLayer();
  updateStickerStatus();
  refreshStripIfReady();
});

clearStickersButton.addEventListener("click", () => {
  stickers = [];
  selectedStickerId = null;

  renderStickerLayer();
  updateStickerStatus();
  refreshStripIfReady();
});

// ------------------------------
// 7. FRAME CHANGES
// ------------------------------

frameSelect.addEventListener("change", () => {
  refreshStripIfReady();
});

// ------------------------------
// 8. DOWNLOAD PNG
// ------------------------------

downloadButton.addEventListener("click", () => {
  if (capturedPhotos.length !== 4) return;

  const link = document.createElement("a");
  link.download = "hogwarts-magical-photo.png";
  link.href = stripCanvas.toDataURL("image/png");
  link.click();
});

// ------------------------------
// 9. QR SHARING
// ------------------------------

shareButton.addEventListener("click", async () => {
  if (capturedPhotos.length !== 4) return;

  shareButton.disabled = true;
  statusText.textContent = "Creating your magical share link...";

  try {
    const blob = await new Promise(resolve => {
      stripCanvas.toBlob(resolve, "image/png");
    });

    if (!blob) throw new Error("Could not create image.");

    const formData = new FormData();
    formData.append("photo", blob, "magical-photo.png");

    const response = await fetch("/api/photos", {
      method: "POST",
      body: formData
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Upload failed.");
    }

    document.getElementById("qrImage").src = result.qr;
    document.getElementById("shareLink").textContent = result.photoUrl;
    document.getElementById("shareArea").hidden = false;

    statusText.textContent = "Your magical photo is ready to share!";

  } catch (error) {
    console.error(error);
    statusText.textContent = error.message || "Could not create QR code.";
  } finally {
    shareButton.disabled = false;
  }
});

// ------------------------------
// 10. INITIALIZE
// ------------------------------

updateLiveFilter();
updateStickerStatus();
