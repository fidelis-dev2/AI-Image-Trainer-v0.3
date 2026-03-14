const session = attachCommonUi();
if (session) {
  const name = document.getElementById('currentUserName');
  if (name) name.textContent = `${session.fullName} (${session.role})`;
  const users = getUsers();
  const model = getModel();
  const predictions = getPredictions();

  document.getElementById('totalUsers').textContent = users.length;
  document.getElementById('totalClasses').textContent = model?.classes?.length || 0;
  document.getElementById('totalImages').textContent = model?.trainingImageCount || 0;
  document.getElementById('totalPredictions').textContent = predictions.length;

  const modelSummary = document.getElementById('modelSummary');
  if (modelSummary) {
    if (!model) {
      modelSummary.innerHTML = '<div class="alert alert-warning mb-0">No model trained yet. Go to <strong>Train Model</strong> and upload images to create one.</div>';
    } else {
      modelSummary.innerHTML = `
        <div class="row g-3">
          <div class="col-sm-6"><div class="p-3 rounded-4 bg-light"><div class="text-muted small">Model Type</div><div class="fw-bold">Lightweight centroid classifier</div></div></div>
          <div class="col-sm-6"><div class="p-3 rounded-4 bg-light"><div class="text-muted small">Feature Size</div><div class="fw-bold">${model.featureLength}</div></div></div>
          <div class="col-sm-6"><div class="p-3 rounded-4 bg-light"><div class="text-muted small">Trained Classes</div><div class="fw-bold">${model.classes.join(', ')}</div></div></div>
          <div class="col-sm-6"><div class="p-3 rounded-4 bg-light"><div class="text-muted small">Training Images</div><div class="fw-bold">${model.trainingImageCount}</div></div></div>
        </div>`;
    }
  }

  const list = document.getElementById('recentPredictions');
  if (list) {
    list.innerHTML = predictions.slice(-5).reverse().map(p => `
      <div class="item">
        <div class="fw-semibold">${p.predictedClass}</div>
        <div class="text-muted small">Confidence: ${p.confidence}%</div>
        <div class="text-muted small">${new Date(p.time).toLocaleString()}</div>
      </div>`).join('') || '<div class="text-muted">No predictions yet.</div>';
  }
}
