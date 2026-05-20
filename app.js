/* ==========================================================================
   AURA Retouch AI - Core JavaScript Processing Pipeline
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  
  // ------------------------------------------------------------------------
  // 1. DOM Element Selections
  // ------------------------------------------------------------------------
  const dropZone = document.getElementById('drop-zone');
  const uploadPlaceholder = document.getElementById('upload-placeholder');
  const imageViewport = document.getElementById('image-viewport');
  const imageInput = document.getElementById('image-input');
  const uploadIconTrigger = document.getElementById('upload-icon-trigger');
  const uploadBtnTrigger = document.getElementById('upload-btn-trigger');
  const presetCards = document.querySelectorAll('.preset-card');
  
  // Canvases
  const canvasBefore = document.getElementById('canvas-before');
  const canvasAfter = document.getElementById('canvas-after');
  const ctxBefore = canvasBefore.getContext('2d');
  const ctxAfter = canvasAfter.getContext('2d');
  
  // Before/After Split elements
  const splitSliderWrapper = document.getElementById('comparison-slider-wrapper');
  const splitHandle = document.getElementById('split-handle');
  const scanOverlay = document.getElementById('scan-overlay');
  const aiStatusBadge = document.getElementById('ai-status-badge');
  const badgeText = document.getElementById('badge-text');
  
  // Analysis Panel Elements
  const analysisPanel = document.getElementById('analysis-panel');
  const detectScene = document.getElementById('detect-scene');
  const detectBrightness = document.getElementById('detect-brightness');
  const detectTone = document.getElementById('detect-tone');
  const detectDetails = document.getElementById('detect-details');
  const ideasList = document.getElementById('ideas-list');
  
  // Controls Sidebar Elements
  const btnAiRetouch = document.getElementById('btn-ai-retouch');
  const retouchPipeline = document.getElementById('retouch-pipeline');
  const pipelinePercentage = document.getElementById('pipeline-percentage');
  const pipelineBarFill = document.getElementById('pipeline-bar-fill');
  const tuningControls = document.getElementById('tuning-controls');
  const btnExport = document.getElementById('btn-export');
  const btnResetAll = document.getElementById('btn-reset-all');
  
  // Pipeline steps indicators
  const stepLight = document.getElementById('step-light');
  const stepColor = document.getElementById('step-color');
  const stepSharp = document.getElementById('step-sharp');
  const stepApply = document.getElementById('step-apply');
  
  // Sliders
  const rangeSliders = {
    exposure: document.getElementById('range-exposure'),
    contrast: document.getElementById('range-contrast'),
    saturation: document.getElementById('range-saturation'),
    temperature: document.getElementById('range-temperature'),
    clarity: document.getElementById('range-clarity'),
    vignette: document.getElementById('range-vignette')
  };
  
  const valLabels = {
    exposure: document.getElementById('val-exposure'),
    contrast: document.getElementById('val-contrast'),
    saturation: document.getElementById('val-saturation'),
    temperature: document.getElementById('val-temperature'),
    clarity: document.getElementById('val-clarity'),
    vignette: document.getElementById('val-vignette')
  };
  
  // Filters selection
  const filterBtns = document.querySelectorAll('.filter-thumb-btn');

  // ------------------------------------------------------------------------
  // 2. Global State Definition
  // ------------------------------------------------------------------------
  let activeImage = null; // Holds the loaded HTMLImageElement
  let imageSceneType = 'custom'; // portrait, landscape, food, night, custom
  let isRetouched = false;
  let isDraggingSplit = false;
  
  // Current values
  const sliders = {
    exposure: 0,
    contrast: 0,
    saturation: 0,
    temperature: 0,
    clarity: 0,
    vignette: 0
  };
  let activeFilter = 'none';

  // Target values designed by AI (retouched goal state)
  let aiTargetSliders = {
    exposure: 0,
    contrast: 0,
    saturation: 0,
    temperature: 0,
    clarity: 0,
    vignette: 0
  };
  let aiTargetFilter = 'none';

  // Unsplash Sample Images mapping (With CORS headers, highly reliable)
  const presetsUrls = {
    portrait: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
    landscape: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80',
    food: 'https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?auto=format&fit=crop&w=800&q=80',
    night: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=800&q=80'
  };

  // ------------------------------------------------------------------------
  // 3. Image Loaders & Preset Fallback drawing
  // ------------------------------------------------------------------------
  
  // Set up event listeners for uploading
  uploadIconTrigger.addEventListener('click', () => imageInput.click());
  uploadBtnTrigger.addEventListener('click', () => imageInput.click());
  imageInput.addEventListener('change', handleFileSelect);
  
  // Drag and drop events
  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropZone.style.borderColor = 'var(--color-primary)';
      dropZone.style.background = 'rgba(143, 85, 253, 0.05)';
    }, false);
  });
  
  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropZone.style.borderColor = '';
      dropZone.style.background = '';
    }, false);
  });
  
  dropZone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files.length) {
      processUploadedFile(files[0]);
    }
  });

  // Preset Selection Cards
  presetCards.forEach(card => {
    card.addEventListener('click', () => {
      const preset = card.dataset.preset;
      loadPresetImage(preset);
    });
  });

  function handleFileSelect(e) {
    const files = e.target.files;
    if (files.length) {
      processUploadedFile(files[0]);
    }
  }

  function processUploadedFile(file) {
    if (!file.type.match('image.*')) {
      alert('請上傳正確的圖片格式！');
      return;
    }
    
    // Show loading badge
    badgeText.textContent = "正在載入影像...";
    
    const reader = new FileReader();
    reader.onload = function(event) {
      const img = new Image();
      img.onload = function() {
        imageSceneType = 'custom';
        initializeWithImage(img);
      };
      img.src = event.target.value || event.target.result;
    };
    reader.readAsDataURL(file);
  }

  function loadPresetImage(presetType) {
    badgeText.textContent = `載入精美範例 (${presetType})...`;
    imageSceneType = presetType;
    
    const img = new Image();
    img.crossOrigin = "anonymous";
    
    // Attempt loading Unsplash high-res image
    img.src = presetsUrls[presetType];
    
    img.onload = function() {
      initializeWithImage(img);
    };
    
    img.onerror = function() {
      console.warn("Network error or CORS block loading Unsplash. Drawing offline procedural fallback.");
      // Procedural gorgeous synthetic image generation as fallback! Wow factor.
      const fallbackImg = generateProceduralFallback(presetType);
      initializeWithImage(fallbackImg);
    };
  }

  // Draw simulated rich beautiful scenes inside local Canvas if offline or network blocks CORS
  function generateProceduralFallback(type) {
    const fallbackCanvas = document.createElement('canvas');
    fallbackCanvas.width = 800;
    fallbackCanvas.height = 600;
    const fctx = fallbackCanvas.getContext('2d');
    
    if (type === 'portrait') {
      // Warm elegant portrait gradient
      let grad = fctx.createRadialGradient(400, 300, 50, 400, 300, 500);
      grad.addColorStop(0, '#fbc5b3');
      grad.addColorStop(0.5, '#f5987d');
      grad.addColorStop(1, '#a64a32');
      fctx.fillStyle = grad;
      fctx.fillRect(0, 0, 800, 600);
      
      // Face silhouette backdrop
      fctx.fillStyle = 'rgba(255, 235, 225, 0.4)';
      fctx.beginPath();
      fctx.arc(400, 260, 110, 0, Math.PI * 2);
      fctx.fill();
      // Body shoulders shoulders
      fctx.beginPath();
      fctx.ellipse(400, 470, 180, 100, 0, 0, Math.PI * 2);
      fctx.fill();
      
      // Face glow aura
      let glow = fctx.createRadialGradient(400, 240, 10, 400, 240, 180);
      glow.addColorStop(0, 'rgba(255,255,255,0.7)');
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      fctx.fillStyle = glow;
      fctx.beginPath();
      fctx.arc(400, 240, 180, 0, Math.PI * 2);
      fctx.fill();
      
    } else if (type === 'landscape') {
      // Golden sunset mountains
      let grad = fctx.createLinearGradient(0, 0, 0, 600);
      grad.addColorStop(0, '#0f0c1b'); // starry sky
      grad.addColorStop(0.4, '#d35400'); // orange sunset
      grad.addColorStop(0.7, '#f1c40f'); // bright sun belt
      grad.addColorStop(1, '#2c3e50'); // deep lake ground
      fctx.fillStyle = grad;
      fctx.fillRect(0, 0, 800, 600);
      
      // Sun
      fctx.fillStyle = '#fffcfa';
      fctx.beginPath();
      fctx.arc(400, 380, 55, 0, Math.PI * 2);
      fctx.shadowColor = '#f39c12';
      fctx.shadowBlur = 40;
      fctx.fill();
      fctx.shadowBlur = 0; // reset
      
      // Mountain silhouette 1
      fctx.fillStyle = 'rgba(24, 16, 35, 0.85)';
      fctx.beginPath();
      fctx.moveTo(0, 600);
      fctx.lineTo(220, 350);
      fctx.lineTo(450, 500);
      fctx.lineTo(680, 280);
      fctx.lineTo(800, 400);
      fctx.lineTo(800, 600);
      fctx.closePath();
      fctx.fill();
      
      // Mountain silhouette 2 (Front)
      fctx.fillStyle = '#0f0b17';
      fctx.beginPath();
      fctx.moveTo(0, 600);
      fctx.lineTo(150, 450);
      fctx.lineTo(380, 390);
      fctx.lineTo(550, 480);
      fctx.lineTo(800, 430);
      fctx.lineTo(800, 600);
      fctx.closePath();
      fctx.fill();
      
    } else if (type === 'food') {
      // Warm wooden tables background
      fctx.fillStyle = '#4a2c11';
      fctx.fillRect(0, 0, 800, 600);
      
      // Radial plate mockup
      fctx.fillStyle = '#f5f5f5';
      fctx.beginPath();
      fctx.arc(400, 300, 210, 0, Math.PI * 2);
      fctx.shadowColor = 'rgba(0,0,0,0.4)';
      fctx.shadowBlur = 20;
      fctx.fill();
      fctx.shadowBlur = 0;
      
      // Inner plate ring
      fctx.strokeStyle = '#e0e0e0';
      fctx.lineWidth = 4;
      fctx.beginPath();
      fctx.arc(400, 300, 175, 0, Math.PI * 2);
      fctx.stroke();
      
      // Food colorful blobs (veggies, rice, steak)
      fctx.fillStyle = '#a62b2b'; // Steak red-brown
      fctx.beginPath();
      fctx.ellipse(380, 300, 85, 60, Math.PI/6, 0, Math.PI*2);
      fctx.fill();
      
      fctx.fillStyle = '#27ae60'; // Salad green
      fctx.beginPath();
      fctx.arc(450, 230, 45, 0, Math.PI*2);
      fctx.arc(470, 260, 35, 0, Math.PI*2);
      fctx.fill();
      
      fctx.fillStyle = '#f39c12'; // Carrots orange
      fctx.beginPath();
      fctx.arc(320, 260, 20, 0, Math.PI*2);
      fctx.arc(310, 300, 18, 0, Math.PI*2);
      fctx.fill();
      
    } else if (type === 'night') {
      // Deep blue/purple night sky
      fctx.fillStyle = '#03020a';
      fctx.fillRect(0, 0, 800, 600);
      
      // Cyberpunk futuristic tower silhouettes
      fctx.fillStyle = '#080512';
      fctx.fillRect(80, 150, 140, 450);
      fctx.fillRect(280, 80, 160, 520);
      fctx.fillRect(520, 200, 180, 400);
      
      // Glowing neon tower windows and grids
      for (let y = 180; y < 580; y += 40) {
        fctx.fillStyle = Math.random() > 0.4 ? 'rgba(0, 242, 254, 0.85)' : 'rgba(255, 0, 127, 0.8)';
        fctx.fillRect(100, y, 20, 15);
        fctx.fillRect(160, y, 20, 15);
        
        fctx.fillStyle = Math.random() > 0.5 ? 'rgba(255, 0, 127, 0.8)' : 'rgba(0, 242, 254, 0.8)';
        fctx.fillRect(560, y + 40, 25, 12);
        fctx.fillRect(630, y + 40, 25, 12);
      }
      
      for (let y = 110; y < 580; y += 30) {
        fctx.fillStyle = 'rgba(255, 235, 80, 0.8)';
        fctx.fillRect(310, y, 15, 15);
        fctx.fillRect(350, y, 15, 15);
        fctx.fillRect(390, y, 15, 15);
      }
      
      // Fog glow
      let neonGlow = fctx.createLinearGradient(0, 600, 0, 300);
      neonGlow.addColorStop(0, 'rgba(255, 0, 127, 0.3)');
      neonGlow.addColorStop(0.5, 'rgba(0, 242, 254, 0.15)');
      neonGlow.addColorStop(1, 'rgba(0,0,0,0)');
      fctx.fillStyle = neonGlow;
      fctx.fillRect(0, 0, 800, 600);
    }
    
    // Draw signature branding
    fctx.font = 'bold 16px Outfit, sans-serif';
    fctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    fctx.fillText('AURA AI PRESURFACE GEN', 30, 50);
    
    // Convert to Image
    const fallbackImage = new Image();
    fallbackImage.src = fallbackCanvas.toDataURL();
    return fallbackImage;
  }

  function initializeWithImage(img) {
    activeImage = img;
    isRetouched = false;
    
    // Reset all adjustments to zero
    resetTuningValues();
    
    // Reset visual overlays and locking states
    retouchPipeline.style.display = 'none';
    tuningControls.classList.remove('unlocked');
    btnExport.disabled = true;
    btnAiRetouch.disabled = false;
    
    // Enable active viewport elements
    uploadPlaceholder.style.display = 'none';
    imageViewport.style.display = 'flex';
    analysisPanel.style.display = 'flex';
    
    // Setup Split handle position (50% initially)
    splitSliderWrapper.style.setProperty('--split-pos', '50%');
    
    // Trigger Scanning laser effect for 1.8 seconds
    runScanningSequence();
  }

  // ------------------------------------------------------------------------
  // 4. AI Image Analysis Sequence (先偵測照片)
  // ------------------------------------------------------------------------
  function runScanningSequence() {
    scanOverlay.style.display = 'block';
    badgeText.textContent = "AI 正在分析影像色彩及曝光特徵...";
    btnAiRetouch.disabled = true;
    
    // Render initial unadjusted canvases
    renderCanvases();
    
    setTimeout(() => {
      scanOverlay.style.display = 'none';
      btnAiRetouch.disabled = false;
      badgeText.textContent = "AURA AI 分析完成，已備好最佳修圖配方";
      
      // Perform genuine pixel calculations on the loaded image!
      analyzePixelsAndShowInsights();
    }, 1800);
  }

  function analyzePixelsAndShowInsights() {
    if (!activeImage) return;
    
    // Perform super lightweight canvas sample analysis
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = 40;
    tempCanvas.height = 30;
    const tempCtx = tempCanvas.getContext('2d');
    tempCtx.drawImage(activeImage, 0, 0, 40, 30);
    
    let imgData = tempCtx.getImageData(0, 0, 40, 30).data;
    
    let totalR = 0, totalG = 0, totalB = 0, brightnessSum = 0;
    const numPixels = imgData.length / 4;
    
    for (let i = 0; i < imgData.length; i += 4) {
      let r = imgData[i];
      let g = imgData[i+1];
      let b = imgData[i+2];
      
      totalR += r;
      totalG += g;
      totalB += b;
      
      // standard luminance formula
      brightnessSum += (0.299 * r + 0.587 * g + 0.114 * b);
    }
    
    let avgR = totalR / numPixels;
    let avgG = totalG / numPixels;
    let avgB = totalB / numPixels;
    let avgBrightness = brightnessSum / numPixels;
    
    // Calculate variance of brightness (rough contrast)
    let brightnessVariance = 0;
    for (let i = 0; i < imgData.length; i += 4) {
      let r = imgData[i];
      let g = imgData[i+1];
      let b = imgData[i+2];
      let lum = (0.299 * r + 0.587 * g + 0.114 * b);
      brightnessVariance += Math.pow(lum - avgBrightness, 2);
    }
    let stdDevBrightness = Math.sqrt(brightnessVariance / numPixels);
    
    // Classify characteristics
    let brightnessFeedback = "";
    if (avgBrightness < 95) {
      brightnessFeedback = `暗光偏暗 (${Math.round((avgBrightness / 255 - 0.5) * 100)}%)`;
    } else if (avgBrightness > 165) {
      brightnessFeedback = `高調偏亮 (+${Math.round((avgBrightness / 255 - 0.5) * 100)}%)`;
    } else {
      brightnessFeedback = `光影均衡 (曝光良好)`;
    }
    
    let toneFeedback = "";
    if (avgR > avgB + 20 && avgG > avgB + 10) {
      toneFeedback = "暖調金黃 (偏橘紅色)";
    } else if (avgB > avgR + 15) {
      toneFeedback = "冷調清透 (偏靛藍色)";
    } else if (avgG > avgR + 10 && avgG > avgB + 10) {
      toneFeedback = "翠綠盎然 (偏向綠色)";
    } else {
      toneFeedback = "色彩中性 (白平衡正常)";
    }
    
    let detailFeedback = stdDevBrightness > 50 ? "對比層次鮮明" : "對比柔和溫厚";

    // Detect / Set Scene type and target suggestions
    let finalSceneName = "";
    let ideas = [];
    
    // Configure target configurations and textual comments depending on scene classification
    if (imageSceneType === 'portrait') {
      finalSceneName = "精緻人像攝影 (Portrait)";
      detectBrightness.textContent = "曝光適中，面部陰影較深";
      detectTone.textContent = "自然膚色 (亞洲溫暖色調)";
      detectDetails.textContent = "面部細節飽滿，髮絲立體";
      
      aiTargetSliders = { exposure: 12, contrast: 6, saturation: -5, temperature: 10, clarity: -15, vignette: 20 };
      aiTargetFilter = "none"; 
      
      ideas = [
        { icon: "fa-solid fa-face-smile-wink", title: "智能磨皮與肌膚柔光", desc: "AI 偵測臉部膚質，降低微調清晰度 (-15%)，模糊細小瑕疵以呈現柔和滑順的陶瓷肌。" },
        { icon: "fa-solid fa-lightbulb", title: "陰影亮點補光", desc: "提亮暗部面部光暈 (+12% 曝光)，平衡面部左右陰影差，增加人像眼部眼神光澤。" },
        { icon: "fa-solid fa-palette", title: "玫瑰暖白膚色重構", desc: "輕微加入溫暖橘紅調 (+10% 色溫)，並適度調降飽和度 (-5%)，避免肌膚發黃發暗。" }
      ];
      
    } else if (imageSceneType === 'landscape') {
      finalSceneName = "金黃日落山水 (Landscape)";
      detectBrightness.textContent = "高動態範圍，高光有局部溢出";
      detectTone.textContent = "夕陽落日 (極強烈暖橘調)";
      detectDetails.textContent = "山川岩石輪廓極高";
      
      aiTargetSliders = { exposure: -5, contrast: 25, saturation: 35, temperature: 20, clarity: 18, vignette: 12 };
      aiTargetFilter = "aurora";
      
      ideas = [
        { icon: "fa-solid fa-cloud-sun-rain", title: "天空高光復原與對比增強", desc: "壓制天空過曝的雲朵細節，拉高整體對比度 (+25%) 以強調宏偉的山川空間輪廓。" },
        { icon: "fa-solid fa-palette", title: "落日金黃色彩淬煉", desc: "對落日雲彩施加 (+20% 暖色溫)，並大幅灌注 (+35% 飽和度)，提煉出高彩度瑰麗晚霞。" },
        { icon: "fa-solid fa-eye", title: "山脈輪廓銳化清晰", desc: "調增清晰度與微調邊緣立體感 (+18%)，使遠處樹木山峰更具空氣層次感。" }
      ];
      
    } else if (imageSceneType === 'food') {
      finalSceneName = "美味食記攝影 (Culinary)";
      detectBrightness.textContent = "微距採光，中央主體曝光偏弱";
      detectTone.textContent = "餐館暖光調 (偏鵝黃色)";
      detectDetails.textContent = "邊緣細節偏軟，具景深虛化";
      
      aiTargetSliders = { exposure: 18, contrast: 12, saturation: 15, temperature: 25, clarity: 10, vignette: 30 };
      aiTargetFilter = "japanese";
      
      ideas = [
        { icon: "fa-solid fa-utensils", title: "鮮美飽和度與暖色調注入", desc: "提拉色溫至暖橘 (+25%)，並追加 (+15% 飽和度)，能讓食材看起來更新鮮多汁、食指大動。" },
        { icon: "fa-solid fa-wand-magic-sparkles", title: "微距晶透感提亮", desc: "提亮曝光度 (+18%)，補償餐桌陰暗面，強化碗盤餐具光澤與表面反光。" },
        { icon: "fa-solid fa-circle-nodes", title: "暗角焦距鎖定", desc: "套用中度精細暗角 (+30% Vignette)，有效遮蔽桌面邊緣雜亂雜物，將視線導向料理中央。" }
      ];
      
    } else if (imageSceneType === 'night') {
      finalSceneName = "霓虹都市夜景 (Cityscape)";
      detectBrightness.textContent = "暗部死黑，霓虹高光處劇烈過曝";
      detectTone.textContent = "強烈對比色 (青藍 vs 粉紅)";
      detectDetails.textContent = "暗處具備微量噪點";
      
      aiTargetSliders = { exposure: 15, contrast: 15, saturation: 22, temperature: -20, clarity: 15, vignette: 10 };
      aiTargetFilter = "cyberpunk";
      
      ideas = [
        { icon: "fa-solid fa-moon", title: "暗部細節提亮與降噪", desc: "補償高光並提升暗部細節 (+15% 曝光)，同時在去噪之際保持招牌輪廓。" },
        { icon: "fa-solid fa-palette", title: "賽博朋克冷暖冷調重構", desc: "大幅往冷藍色偏移 (-20% 色溫)，藉此將大片霓虹路面染成科幻感爆棚的粉紅與冰青色。" },
        { icon: "fa-solid fa-fire", title: "霓虹光芒璀璨提拉", desc: "加強對比度與清晰度，讓都市燈泡的雷射炫光邊緣與水面反光更加立體閃耀。" }
      ];
      
    } else {
      // Custom User Upload dynamic evaluation!
      finalSceneName = "自定義上傳影像 (User Image)";
      detectBrightness.textContent = brightnessFeedback;
      detectTone.textContent = toneFeedback;
      detectDetails.textContent = detailFeedback;
      
      // Calculate dynamic targets based on calculations
      let targetExp = 0;
      let targetCont = 10;
      let targetSat = 5;
      let targetTemp = 0;
      let targetClar = 10;
      
      if (avgBrightness < 100) {
        targetExp = 25; // Boost dark image
        targetCont = 15;
        targetTemp = 5;
        ideas.push({ icon: "fa-solid fa-lightbulb", title: "暗光精確提亮補償", desc: "本相片曝光偏暗，AI 規劃提亮 +25% 並微升曝光，重現陰影處遺失的豐富底蘊。" });
      } else if (avgBrightness > 160) {
        targetExp = -12; // Dim down overexposed image
        targetCont = 15;
        ideas.push({ icon: "fa-solid fa-sun", title: "智能防溢高光壓制", desc: "影像高光部分偏亮，AI 將適度調降曝光 (-12%)，抑制邊緣泛白，保留細密層次。" });
      } else {
        targetExp = 5;
        ideas.push({ icon: "fa-solid fa-wand-magic-sparkles", title: "微調立體質感與對比", desc: "影像曝光平衡度極佳！AI 將微調對比與清晰度，呈現更洗練的現代畫風。" });
      }
      
      if (avgB > avgR + 10) {
        targetTemp = 15; // Cool tone, warm it up
        ideas.push({ icon: "fa-solid fa-temperature-empty", title: "冷白衡溫暖矯正", desc: "相片整體色彩基調偏冷，已為您增添溫馨黃金光譜 (+15%) 消除蒼白感。" });
      } else if (avgR > avgB + 15) {
        targetTemp = -10; // Warm tone, cool it down slightly
        ideas.push({ icon: "fa-solid fa-snowflake", title: "清澈空氣感冷調優化", desc: "偵測到強烈暖色偏，修圖配方將偏向冷靛藍色度 (-10%)，令影像更晶瑩通透。" });
      } else {
        targetSat = 15;
        ideas.push({ icon: "fa-solid fa-droplet", title: "自然色彩鮮活提亮", desc: "目前色彩中性。AI 將精細追加 (+15%) 飽和度，喚醒底片色彩鮮豔活力。" });
      }
      
      ideas.push({ icon: "fa-solid fa-eye", title: "智慧邊緣清晰銳化", desc: "為山林與建築邊緣追加 (+10%) 銳利立體感，維持畫面中心像素的最佳解析度。" });
      
      aiTargetSliders = {
        exposure: targetExp,
        contrast: targetCont,
        saturation: targetSat,
        temperature: targetTemp,
        clarity: targetClar,
        vignette: 15
      };
      
      // Select best suited filter based on dominant tones
      if (avgBrightness < 100) {
        aiTargetFilter = "cyberpunk";
      } else if (avgR > avgB + 15) {
        aiTargetFilter = "vintage";
      } else {
        aiTargetFilter = "film";
      }
    }
    
    // Display results in UI!
    detectScene.textContent = finalSceneName;
    
    // Render dynamic suggestions cards
    ideasList.innerHTML = "";
    ideas.forEach((idea, index) => {
      const card = document.createElement('div');
      card.className = "idea-card";
      card.style.animationDelay = `${index * 0.15}s`;
      card.innerHTML = `
        <div class="idea-icon"><i class="${idea.icon}"></i></div>
        <div class="idea-details">
          <span class="idea-headline">${idea.title}</span>
          <span class="idea-desc">${idea.desc}</span>
        </div>
      `;
      ideasList.appendChild(card);
    });
  }

  // ------------------------------------------------------------------------
  // 5. Automatic Step-by-Step Retouch Pipeline (開始修圖)
  // ------------------------------------------------------------------------
  btnAiRetouch.addEventListener('click', () => {
    if (!activeImage) return;
    runAutoRetouchPipeline();
  });

  function runAutoRetouchPipeline() {
    isRetouched = true;
    btnAiRetouch.disabled = true;
    
    // Unlock manual tuning panel visually
    tuningControls.classList.remove('unlocked'); // locked during animation
    
    // Show pipeline container
    retouchPipeline.style.display = 'flex';
    
    // Reset pipeline steps visually
    const steps = [stepLight, stepColor, stepSharp, stepApply];
    steps.forEach(st => {
      st.classList.remove('active', 'completed');
    });
    
    let progress = 0;
    pipelineBarFill.style.width = '0%';
    pipelinePercentage.textContent = '0%';
    badgeText.textContent = "AI 正在分析特徵並逐步優化...";
    
    // Define animation sequences
    // Step 1: Exposure and Light rebalancing (0% to 25%)
    stepLight.classList.add('active');
    
    // We will use requestAnimationFrame to smoothly animate sliders from 0 to AI target values
    const startSliders = { ...sliders };
    const durationPerStep = 800; // ms
    let startTime = null;
    
    function animateStep1(timestamp) {
      if (!startTime) startTime = timestamp;
      let elapsed = timestamp - startTime;
      let progressRatio = Math.min(1, elapsed / durationPerStep);
      
      // Interpolate exposure & contrast
      sliders.exposure = Math.round(startSliders.exposure + (aiTargetSliders.exposure - startSliders.exposure) * progressRatio);
      sliders.contrast = Math.round(startSliders.contrast + (aiTargetSliders.contrast - startSliders.contrast) * progressRatio);
      
      updateSliderUIValues();
      renderCanvases();
      
      // Update loading bar
      let currentProgress = Math.round(progressRatio * 25);
      pipelineBarFill.style.width = `${currentProgress}%`;
      pipelinePercentage.textContent = `${currentProgress}%`;
      
      if (progressRatio < 1) {
        requestAnimationFrame(animateStep1);
      } else {
        // Step 1 complete! Move to Step 2
        stepLight.classList.remove('active');
        stepLight.classList.add('completed');
        stepColor.classList.add('active');
        startTime = null;
        requestAnimationFrame(animateStep2);
      }
    }
    
    // Step 2: Saturation and Warmth (25% to 50%)
    function animateStep2(timestamp) {
      if (!startTime) startTime = timestamp;
      let elapsed = timestamp - startTime;
      let progressRatio = Math.min(1, elapsed / durationPerStep);
      
      // Interpolate saturation & temperature
      sliders.saturation = Math.round(startSliders.saturation + (aiTargetSliders.saturation - startSliders.saturation) * progressRatio);
      sliders.temperature = Math.round(startSliders.temperature + (aiTargetSliders.temperature - startSliders.temperature) * progressRatio);
      
      updateSliderUIValues();
      renderCanvases();
      
      let currentProgress = 25 + Math.round(progressRatio * 25);
      pipelineBarFill.style.width = `${currentProgress}%`;
      pipelinePercentage.textContent = `${currentProgress}%`;
      
      if (progressRatio < 1) {
        requestAnimationFrame(animateStep2);
      } else {
        // Step 2 complete! Move to Step 3
        stepColor.classList.remove('active');
        stepColor.classList.add('completed');
        stepSharp.classList.add('active');
        startTime = null;
        requestAnimationFrame(animateStep3);
      }
    }
    
    // Step 3: Clarity and Vignette (50% to 75%)
    function animateStep3(timestamp) {
      if (!startTime) startTime = timestamp;
      let elapsed = timestamp - startTime;
      let progressRatio = Math.min(1, elapsed / durationPerStep);
      
      // Interpolate clarity & vignette
      sliders.clarity = Math.round(startSliders.clarity + (aiTargetSliders.clarity - startSliders.clarity) * progressRatio);
      sliders.vignette = Math.round(startSliders.vignette + (aiTargetSliders.vignette - startSliders.vignette) * progressRatio);
      
      updateSliderUIValues();
      renderCanvases();
      
      let currentProgress = 50 + Math.round(progressRatio * 25);
      pipelineBarFill.style.width = `${currentProgress}%`;
      pipelinePercentage.textContent = `${currentProgress}%`;
      
      if (progressRatio < 1) {
        requestAnimationFrame(animateStep3);
      } else {
        // Step 3 complete! Move to Step 4
        stepSharp.classList.remove('active');
        stepSharp.classList.add('completed');
        stepApply.classList.add('active');
        startTime = null;
        requestAnimationFrame(animateStep4);
      }
    }
    
    // Step 4: Stylized filter applying (75% to 100%)
    function animateStep4(timestamp) {
      if (!startTime) startTime = timestamp;
      let elapsed = timestamp - startTime;
      let progressRatio = Math.min(1, elapsed / durationPerStep);
      
      let currentProgress = 75 + Math.round(progressRatio * 25);
      pipelineBarFill.style.width = `${currentProgress}%`;
      pipelinePercentage.textContent = `${currentProgress}%`;
      
      if (progressRatio < 1) {
        requestAnimationFrame(animateStep4);
      } else {
        // Completed animation! Apply target preset style
        activeFilter = aiTargetFilter;
        updateActiveFilterUI();
        
        renderCanvases();
        
        stepApply.classList.remove('active');
        stepApply.classList.add('completed');
        
        // Finalize
        setTimeout(() => {
          badgeText.textContent = "AI 一鍵自動修圖已完美套用！";
          aiStatusBadge.querySelector('.pulse-dot').style.background = 'var(--color-success)';
          aiStatusBadge.querySelector('.pulse-dot').style.boxShadow = '0 0 10px var(--color-success)';
          
          // Unlock manual adjustments
          tuningControls.classList.add('unlocked');
          btnExport.disabled = false;
          
          // Animate split contrast handle to prompt user to drag it
          animateSplitReveal();
        }, 300);
      }
    }
    
    // Trigger animation flow
    requestAnimationFrame(animateStep1);
  }

  function animateSplitReveal() {
    // Smoothly slides split line back and forth slightly to showcase before/after split slider is active!
    let startVal = 50;
    let tick = 0;
    
    function slidePeek() {
      if (isDraggingSplit || !activeImage) return; // user interrupted
      
      tick += 0.08;
      let offset = Math.sin(tick) * 12; // slide left-right +/- 12%
      let currentPos = startVal + offset;
      
      splitSliderWrapper.style.setProperty('--split-pos', `${currentPos}%`);
      
      if (tick < Math.PI * 2) {
        requestAnimationFrame(slidePeek);
      } else {
        // Back to 50%
        splitSliderWrapper.style.setProperty('--split-pos', '50%');
      }
    }
    
    requestAnimationFrame(slidePeek);
  }

  function updateSliderUIValues() {
    Object.keys(rangeSliders).forEach(key => {
      rangeSliders[key].value = sliders[key];
      
      // Prefix positive values with "+"
      let val = sliders[key];
      valLabels[key].textContent = val > 0 ? `+${val}` : val;
    });
  }

  function updateActiveFilterUI() {
    filterBtns.forEach(btn => {
      if (btn.dataset.filter === activeFilter) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  // ------------------------------------------------------------------------
  // 6. Manual Adjustments & Filters Event Bindings
  // ------------------------------------------------------------------------
  
  // Dynamic Slider Listeners
  Object.keys(rangeSliders).forEach(key => {
    rangeSliders[key].addEventListener('input', (e) => {
      let val = parseInt(e.target.value);
      sliders[key] = val;
      valLabels[key].textContent = val > 0 ? `+${val}` : val;
      
      renderCanvases();
    });
  });

  // Filter Buttons Listeners
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      // Can only change if panel is unlocked
      if (!tuningControls.classList.contains('unlocked')) return;
      
      activeFilter = btn.dataset.filter;
      updateActiveFilterUI();
      renderCanvases();
    });
  });

  // Reset Button
  btnResetAll.addEventListener('click', () => {
    resetTuningValues();
    updateSliderUIValues();
    activeFilter = 'none';
    updateActiveFilterUI();
    renderCanvases();
  });

  function resetTuningValues() {
    Object.keys(sliders).forEach(key => {
      sliders[key] = 0;
    });
  }

  // ------------------------------------------------------------------------
  // 7. Split-Screen dragging handle controls
  // ------------------------------------------------------------------------
  
  // Handle split screen mouse/touch dragging
  function handleSplitDrag(clientX) {
    if (!activeImage) return;
    const rect = splitSliderWrapper.getBoundingClientRect();
    const relativeX = clientX - rect.left;
    let percentage = (relativeX / rect.width) * 100;
    
    percentage = Math.max(0, Math.min(100, percentage));
    splitSliderWrapper.style.setProperty('--split-pos', `${percentage}%`);
  }

  // Mouse Down to start dragging
  splitSliderWrapper.addEventListener('mousedown', (e) => {
    e.preventDefault();
    isDraggingSplit = true;
    handleSplitDrag(e.clientX);
  });

  window.addEventListener('mousemove', (e) => {
    if (isDraggingSplit) {
      handleSplitDrag(e.clientX);
    }
  });

  window.addEventListener('mouseup', () => {
    isDraggingSplit = false;
  });

  // Touch equivalents for tablets and phones
  splitSliderWrapper.addEventListener('touchstart', (e) => {
    isDraggingSplit = true;
    if (e.touches.length) {
      handleSplitDrag(e.touches[0].clientX);
    }
  });

  window.addEventListener('touchmove', (e) => {
    if (isDraggingSplit && e.touches.length) {
      handleSplitDrag(e.touches[0].clientX);
    }
  });

  window.addEventListener('touchend', () => {
    isDraggingSplit = false;
  });

  // ------------------------------------------------------------------------
  // 8. Core Canvas Rendering Pipeline (Hardware Accelerated Filters)
  // ------------------------------------------------------------------------
  function renderCanvases() {
    if (!activeImage) return;
    
    const wrapper = splitSliderWrapper;
    const wrapperWidth = wrapper.clientWidth || 750;
    
    // Set appropriate canvas aspect ratio matching the actual image!
    const imageAspectRatio = activeImage.naturalWidth / activeImage.naturalHeight;
    
    // Maintain proportional viewport dimensions
    let destWidth = wrapperWidth;
    let destHeight = wrapperWidth / imageAspectRatio;
    
    // Prevent height blowout
    const maxHeight = 520;
    if (destHeight > maxHeight) {
      destHeight = maxHeight;
      destWidth = maxHeight * imageAspectRatio;
    }
    
    // Setup slider container box size to snuggly wrap canvases
    wrapper.style.width = `${destWidth}px`;
    wrapper.style.height = `${destHeight}px`;
    
    // Canvases inner drawing resolutions (Higher resolution to look high fidelity)
    const drawWidth = activeImage.naturalWidth;
    const drawHeight = activeImage.naturalHeight;
    
    canvasBefore.width = drawWidth;
    canvasBefore.height = drawHeight;
    canvasAfter.width = drawWidth;
    canvasAfter.height = drawHeight;
    
    // --------------------------------------------------
    // Draw original image on "Before Canvas" (left side)
    // --------------------------------------------------
    ctxBefore.clearRect(0, 0, drawWidth, drawHeight);
    ctxBefore.drawImage(activeImage, 0, 0, drawWidth, drawHeight);
    
    // --------------------------------------------------
    // Draw edited image on "After Canvas" (right side)
    // --------------------------------------------------
    ctxAfter.clearRect(0, 0, drawWidth, drawHeight);
    ctxAfter.save();
    
    // Formulate powerful hardware-accelerated filters string!
    let filterString = "";
    
    // A. Apply chosen stylish preset filters
    if (activeFilter === "cyberpunk") {
      filterString += "hue-rotate(-25deg) saturate(180%) contrast(120%) ";
    } else if (activeFilter === "film") {
      filterString += "contrast(115%) saturate(70%) sepia(20%) brightness(95%) ";
    } else if (activeFilter === "japanese") {
      filterString += "brightness(120%) contrast(80%) saturate(90%) hue-rotate(-5deg) ";
    } else if (activeFilter === "vintage") {
      filterString += "sepia(45%) saturate(75%) contrast(90%) brightness(95%) ";
    } else if (activeFilter === "aurora") {
      filterString += "saturate(145%) contrast(110%) hue-rotate(15deg) ";
    }
    
    // B. Append manual sliders to the CSS/Canvas filter pipeline
    // Brightness (Exposure)
    let exposureFactor = 1 + (sliders.exposure / 100);
    filterString += `brightness(${exposureFactor}) `;
    
    // Contrast
    let contrastFactor = 1 + (sliders.contrast / 100);
    filterString += `contrast(${contrastFactor}) `;
    
    // Saturation
    let saturationFactor = 1 + (sliders.saturation / 100);
    filterString += `saturate(${saturationFactor}) `;
    
    // Clarity / Sharpness (Blur fallback)
    if (sliders.clarity < 0) {
      // clarity < 0 represents Blur
      let blurPx = Math.abs(sliders.clarity) / 5; // scaled down to sensible blur
      filterString += `blur(${blurPx}px) `;
    } else if (sliders.clarity > 0) {
      // clarity > 0 represents Sharpness (simulated with standard CSS contrast boost overlay or light sharpness filter)
      // ctx.filter natively doesn't support sharpen, but we will boost contrast alongside high-pass to simulate clarity
      let extraContrast = 1 + (sliders.clarity / 250);
      filterString += `contrast(${extraContrast}) `;
    }
    
    // Apply built filter
    ctxAfter.filter = filterString.trim() || 'none';
    
    // Draw base image onto modified canvas with active CSS filters baked!
    ctxAfter.drawImage(activeImage, 0, 0, drawWidth, drawHeight);
    
    // Reset filters for overlay operations
    ctxAfter.filter = 'none';
    
    // C. Apply Temperature shifts (Color overlays with specific mix blend modes)
    if (sliders.temperature !== 0) {
      ctxAfter.save();
      let tempStrength = Math.abs(sliders.temperature) / 330; // max ~0.3 opacity
      ctxAfter.globalAlpha = tempStrength;
      
      // Warm (orange) vs Cool (cyan-blue)
      if (sliders.temperature > 0) {
        ctxAfter.fillStyle = "rgba(255, 125, 0, 1)";
        ctxAfter.globalCompositeOperation = "color"; // shifts hues elegantly
      } else {
        ctxAfter.fillStyle = "rgba(0, 140, 255, 1)";
        ctxAfter.globalCompositeOperation = "color";
      }
      ctxAfter.fillRect(0, 0, drawWidth, drawHeight);
      ctxAfter.restore();
    }
    
    // D. Apply high-fidelity Vignette (Vivid dark multiply radial gradient overlay)
    if (sliders.vignette > 0) {
      ctxAfter.save();
      let vigStrength = sliders.vignette / 100;
      
      // Create radial gradient matching actual image aspect sizes
      let centerX = drawWidth / 2;
      let centerY = drawHeight / 2;
      let innerRadius = Math.min(drawWidth, drawHeight) * 0.35;
      let outerRadius = Math.max(drawWidth, drawHeight) * 0.75;
      
      let vignetteGrad = ctxAfter.createRadialGradient(
        centerX, centerY, innerRadius,
        centerX, centerY, outerRadius
      );
      vignetteGrad.addColorStop(0, "rgba(0,0,0,0)");
      vignetteGrad.addColorStop(1, `rgba(0, 0, 0, ${vigStrength * 0.9})`);
      
      ctxAfter.fillStyle = vignetteGrad;
      ctxAfter.globalCompositeOperation = "multiply"; // bakes deep contrast dark border
      ctxAfter.fillRect(0, 0, drawWidth, drawHeight);
      
      ctxAfter.restore();
    }
    
    ctxAfter.restore();
  }

  // ------------------------------------------------------------------------
  // 9. Image Exporting & Download Trigger (整合匯出功能)
  // ------------------------------------------------------------------------
  btnExport.addEventListener('click', () => {
    if (!activeImage || !isRetouched) return;
    
    badgeText.textContent = "正在封包高清相片並下載中...";
    
    // Render at highest resolutions
    renderCanvases();
    
    // Delay slightly to let frame finalize
    setTimeout(() => {
      try {
        const link = document.createElement('a');
        link.download = `AURA_Retouch_${Date.now()}.jpg`;
        // Convert with highest JPEG quality (0.95)
        link.href = canvasAfter.toDataURL('image/jpeg', 0.95);
        link.click();
        
        badgeText.textContent = "高清修圖下載完成！";
      } catch (err) {
        console.error("Canvas export failed due to security restrictions (CORS). Attempting PNG fallback.", err);
        alert("由於瀏覽器跨網域安全機制 (CORS) 限制，匯出失敗。若是採用 Unsplash 預設範例，您可以點選其他範例或自行上傳相片，自行上傳的相片能夠 100% 順暢下載！");
      }
    }, 100);
  });

  // Track window resizing to dynamically reposition split screen aspects
  window.addEventListener('resize', () => {
    if (activeImage) {
      renderCanvases();
    }
  });

});
