let model;
let recognizer;
let ffmpeg;
let audioBuffer;

// Elementos del DOM
const fileInput = document.getElementById('fileInput');
const modelInput = document.getElementById('modelInput');
const loadModelBtn = document.getElementById('loadModelBtn');
const loadFFmpegBtn = document.getElementById('loadFFmpegBtn');
const extractAudioBtn = document.getElementById('extractAudioBtn');
const transcribeBtn = document.getElementById('transcribeBtn');
const progressBar = document.getElementById('progressBar');
const progressText = document.getElementById('progressText');
const statusText = document.getElementById('status');
const log = document.getElementById('log');
const fileName = document.getElementById('fileName');

fileInput.addEventListener('change', () => {
    fileName.textContent = fileInput.files[0]?.name || "Ningún archivo seleccionado";
});

function logMessage(message) {
    log.textContent += message + "\n";
    log.scrollTop = log.scrollHeight;
}

// Cargar modelo Vosk
loadModelBtn.addEventListener('click', async () => {
    try {
        statusText.textContent = "Estado: cargando modelo...";
        logMessage("Cargando modelo Vosk...");
        const voskModule = await Vosk.createModule();
        const arrayBuffer = await modelInput.files[0].arrayBuffer();
        model = new voskModule.Model(new Uint8Array(arrayBuffer));
        recognizer = new model.Recognizer(16000);
        statusText.textContent = "Modelo cargado ✅";
        logMessage("Modelo cargado correctamente.");
    } catch (error) {
        statusText.textContent = "Error al cargar modelo";
        logMessage("Error: " + error);
    }
});

// Cargar FFmpeg
loadFFmpegBtn.addEventListener('click', async () => {
    try {
        statusText.textContent = "Estado: cargando FFmpeg...";
        logMessage("Cargando FFmpeg...");
        ffmpeg = await FFmpeg.createFFmpeg({ log: true });
        await ffmpeg.load();
        statusText.textContent = "FFmpeg cargado ✅";
        logMessage("FFmpeg listo para extraer audio.");
    } catch (error) {
        statusText.textContent = "Error al cargar FFmpeg";
        logMessage("Error: " + error);
    }
});

// Extraer audio si es video
extractAudioBtn.addEventListener('click', async () => {
    if (!ffmpeg) return alert("Primero carga FFmpeg");
    const file = fileInput.files[0];
    if (!file) return alert("Selecciona un archivo primero");

    logMessage("Extrayendo audio...");
    const data = new Uint8Array(await file.arrayBuffer());
    ffmpeg.FS('writeFile', file.name, data);
    await ffmpeg.run('-i', file.name, 'output.wav');
    const output = ffmpeg.FS('readFile', 'output.wav');
    audioBuffer = output.buffer;
    logMessage("Audio extraído correctamente ✅");
    statusText.textContent = "Audio listo para transcribir";
});

// Transcribir audio y generar PDF
transcribeBtn.addEventListener('click', async () => {
    if (!recognizer) return alert("Primero carga el modelo");
    const file = fileInput.files[0];
    if (!file) return alert("Selecciona un archivo primero");

    const arrayBuffer = audioBuffer || await file.arrayBuffer();
    const audioCtx = new AudioContext();
    const decoded = await audioCtx.decodeAudioData(arrayBuffer);

    logMessage("Iniciando transcripción...");
    statusText.textContent = "Transcribiendo...";

    const channelData = decoded.getChannelData(0);
    recognizer.acceptWaveform(new Int16Array(channelData));
    const result = recognizer.result_string || recognizer.final_result_string;

    logMessage("Transcripción completa ✅");
    statusText.textContent = "Generando PDF...";

    // Crear PDF
    const pdf = new jsPDF();
    pdf.setFont("Helvetica");
    pdf.setFontSize(12);
    const splitText = pdf.splitTextToSize(result, 180);
    pdf.text(splitText, 10, 10);
    pdf.save("transcripcion.pdf");

    logMessage("PDF generado y descargado ✅");
    statusText.textContent = "Listo ✅";
});
