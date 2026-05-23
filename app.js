// ---- タブ切り替え ----

const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const target = btn.dataset.tab;

        tabBtns.forEach(b => b.classList.remove('active'));
        tabContents.forEach(c => c.classList.add('hidden'));

        btn.classList.add('active');
        document.getElementById(target).classList.remove('hidden');

        if (target === 'generator') {
            stopScanner();
        } else if (target === 'reader') {
            startScanner();
        }
    });
});


// ---- QR読み取り ----

let html5QrCode = null;
let isScanning = false;

function startScanner() {
    // 結果表示・再読み取りボタンをリセット
    document.getElementById('result').classList.add('hidden');
    document.getElementById('restart-btn').classList.add('hidden');

    if (!html5QrCode) {
        html5QrCode = new Html5Qrcode('qr-reader');
    }

    if (isScanning) return;

    // スマホはバックカメラ、PCはウェブカメラ（フロント）を使用
    const isMobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
    const cameraConstraint = isMobile ? { facingMode: 'environment' } : { facingMode: 'user' };

    html5QrCode.start(
        cameraConstraint,
        {
            fps: 10,
            qrbox: (viewfinderWidth, viewfinderHeight) => {
                const size = Math.min(viewfinderWidth, viewfinderHeight) * 0.7;
                return { width: size, height: size };
            }
        },
        onScanSuccess,
        () => {} // スキャン中のエラーは無視（フレームごとに呼ばれるため）
    )
    .then(() => {
        isScanning = true;
    })
    .catch(err => {
        console.error('カメラの起動に失敗しました:', err);
    });
}

function stopScanner() {
    if (html5QrCode && isScanning) {
        html5QrCode.stop().then(() => {
            isScanning = false;
        }).catch(() => {});
    }
}

function onScanSuccess(decodedText) {
    stopScanner();

    // 結果を表示
    const resultDiv = document.getElementById('result');
    const resultText = document.getElementById('result-text');
    const openBtn = document.getElementById('open-btn');
    const restartBtn = document.getElementById('restart-btn');

    resultText.textContent = decodedText;
    resultDiv.classList.remove('hidden');
    restartBtn.classList.remove('hidden');

    // URLかどうか判定して「開く」ボタンを出す
    try {
        new URL(decodedText);
        openBtn.href = decodedText;
        openBtn.classList.remove('hidden');
    } catch {
        openBtn.classList.add('hidden');
    }
}

// コピーボタン
document.getElementById('copy-btn').addEventListener('click', () => {
    const text = document.getElementById('result-text').textContent;
    navigator.clipboard.writeText(text).then(() => {
        const btn = document.getElementById('copy-btn');
        const original = btn.textContent;
        btn.textContent = 'コピーしました ✓';
        setTimeout(() => { btn.textContent = original; }, 2000);
    }).catch(() => {
        alert('コピーできませんでした');
    });
});

// もう一度読み取るボタン
document.getElementById('restart-btn').addEventListener('click', () => {
    startScanner();
});


// ---- QR生成 ----

let qrCode = null;

document.getElementById('generate-btn').addEventListener('click', () => {
    const input = document.getElementById('qr-input').value.trim();
    if (!input) return;

    const qrCodeDiv = document.getElementById('qr-code');
    const qrOutput = document.getElementById('qr-output');

    // 既存のQRコードをクリア
    qrCodeDiv.innerHTML = '';
    if (qrCode) {
        qrCode.clear();
    }

    qrCode = new QRCode(qrCodeDiv, {
        text: input,
        width: 256,
        height: 256,
        colorDark: '#1a1a1a',
        colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.M
    });

    qrOutput.classList.remove('hidden');
});

// ダウンロードボタン
document.getElementById('download-btn').addEventListener('click', () => {
    const qrDiv = document.getElementById('qr-code');
    const canvas = qrDiv.querySelector('canvas');
    const img = qrDiv.querySelector('img');
    const source = canvas || img;

    if (!source) return;

    const padding = 24;
    const srcW = canvas ? canvas.width  : img.naturalWidth;
    const srcH = canvas ? canvas.height : img.naturalHeight;

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width  = srcW + padding * 2;
    exportCanvas.height = srcH + padding * 2;
    const ctx = exportCanvas.getContext('2d');

    // 白で全体を塗る（余白＝静粛ゾーン）
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    // QRコードを中央に描画
    ctx.drawImage(source, padding, padding, srcW, srcH);

    const dataUrl = exportCanvas.toDataURL('image/jpeg', 1.0);

    const link = document.createElement('a');
    link.download = 'qrcode.jpg';
    link.href = dataUrl;
    link.click();
});


// ---- 起動 ----

// ページ読み込み時にスキャナー開始
window.addEventListener('load', () => {
    startScanner();
});

// Service Worker 登録（PWA用）
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./service-worker.js').catch(() => {});
}
