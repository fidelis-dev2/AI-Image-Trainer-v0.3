const sessionTrain = attachCommonUi();
let classCounter = 0;
const classContainer = document.getElementById('classContainer');
const addClassBtn = document.getElementById('addClassBtn');
const trainBtn = document.getElementById('trainBtn');
const resetDatasetBtn = document.getElementById('resetDatasetBtn');
const trainingLog = document.getElementById('trainingLog');
const datasetBadge = document.getElementById('datasetBadge');
const trainingProgress = document.getElementById('trainingProgress');

function addClassCard(name = '') {
  classCounter += 1;
  const classId = `class-${classCounter}`;
  const html = `
    <div class="col-lg-6">
      <div class="class-box" data-class-id="${classId}">
        <div class="d-flex justify-content-between align-items-center mb-3 gap-2">
          <input class="form-control form-control-lg class-name" placeholder="Class name e.g. Healthy" value="${name}">
          <button class="btn btn-outline-danger remove-class"><i class="bi bi-x-lg"></i></button>
        </div>
        <input type="file" class="form-control" accept="image/*" multiple>
        <div class="preview-grid"></div>
      </div>
    </div>`;
  classContainer.insertAdjacentHTML('beforeend', html);
  bindClassEvents();
  updateBadge();
}

function bindClassEvents() {
  classContainer.querySelectorAll('.class-box').forEach(box => {
    const removeBtn = box.querySelector('.remove-class');
    const fileInput = box.querySelector('input[type="file"]');
    const previewGrid = box.querySelector('.preview-grid');

    if (!removeBtn.dataset.bound) {
      removeBtn.dataset.bound = '1';
      removeBtn.addEventListener('click', () => {
        box.closest('.col-lg-6').remove();
        updateBadge();
      });
    }

    if (!fileInput.dataset.bound) {
      fileInput.dataset.bound = '1';
      fileInput.addEventListener('change', () => {
        previewGrid.innerHTML = '';
        [...fileInput.files].forEach(file => {
          const reader = new FileReader();
          reader.onload = e => {
            const div = document.createElement('div');
            div.className = 'preview-thumb';
            div.innerHTML = `<img src="${e.target.result}" alt="preview"><small>${file.name}</small>`;
            previewGrid.appendChild(div);
          };
          reader.readAsDataURL(file);
        });
      });
    }
  });
}

function updateBadge() {
  datasetBadge.textContent = `${classContainer.querySelectorAll('.class-box').length} classes configured`;
}

function imageToFeatureVector(imageSource, size = 24) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(imageSource, 0, 0, size, size);
  const data = ctx.getImageData(0, 0, size, size).data;
  const out = [];
  for (let i = 0; i < data.length; i += 4) {
    out.push(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255);
  }
  return out;
}

function meanVector(vectors) {
  const length = vectors[0].length;
  const sum = new Array(length).fill(0);
  vectors.forEach(vec => { for (let i = 0; i < length; i++) sum[i] += vec[i]; });
  return sum.map(v => v / vectors.length);
}

function distance(a, b) {
  let total = 0;
  for (let i = 0; i < a.length; i++) {
    const diff = a[i] - b[i];
    total += diff * diff;
  }
  return Math.sqrt(total);
}

async function fileToImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

async function buildModelFromDataset() {
  const classBoxes = [...document.querySelectorAll('.class-box')];
  const prepared = [];
  let totalImageCount = 0;
  for (const box of classBoxes) {
    const className = box.querySelector('.class-name').value.trim();
    const files = [...box.querySelector('input[type="file"]').files];
    if (!className || files.length === 0) continue;
    const vectors = [];
    for (const file of files) {
      const img = await fileToImage(file);
      vectors.push(imageToFeatureVector(img, 24));
      totalImageCount += 1;
    }
    prepared.push({ className, vectors });
  }
  if (prepared.length < 2) throw new Error('Please provide at least 2 classes with images.');
  const centroids = prepared.map(entry => ({
    className: entry.className,
    centroid: meanVector(entry.vectors),
    imageCount: entry.vectors.length
  }));
  return {
    type: 'centroid-classifier',
    size: 24,
    featureLength: centroids[0].centroid.length,
    classes: centroids.map(c => c.className),
    centroids,
    trainingImageCount: totalImageCount,
    trainedBy: sessionTrain?.fullName || 'Unknown',
    trainedAt: new Date().toISOString()
  };
}

function simulateProgress(percent, message) {
  trainingProgress.style.width = `${percent}%`;
  trainingProgress.textContent = `${percent}%`;
  trainingLog.textContent = message;
}

addClassBtn?.addEventListener('click', () => addClassCard());
resetDatasetBtn?.addEventListener('click', () => {
  Swal.fire({ icon: 'question', title: 'Reset dataset?', showCancelButton: true }).then(res => {
    if (!res.isConfirmed) return;
    classContainer.innerHTML = '';
    addClassCard('Healthy');
    addClassCard('Sick');
    simulateProgress(0, 'Dataset reset.');
    updateBadge();
  });
});

trainBtn?.addEventListener('click', async () => {
  try {
    simulateProgress(15, 'Preparing image previews and vectors...');
    const model = await buildModelFromDataset();
    simulateProgress(70, 'Computing centroids for each class...');
    saveModel(model);
    setTimeout(() => simulateProgress(100, 'Training complete. Model saved in browser.'), 250);
    Swal.fire({ icon: 'success', title: 'Training completed', text: `Model trained with ${model.trainingImageCount} images across ${model.classes.length} classes.` });
  } catch (error) {
    simulateProgress(0, 'Training failed.');
    Swal.fire({ icon: 'error', title: 'Training failed', text: error.message || String(error) });
  }
});

addClassCard('Healthy');
addClassCard('Sick');
