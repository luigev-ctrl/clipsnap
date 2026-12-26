import { Input, Output, Conversion, ALL_FORMATS, BlobSource, BufferTarget, Mp4OutputFormat }
  from './vendor/mediabunny.min.mjs';
import { formatTime, parseTime, clipName } from './time.js';

const $ = id => document.getElementById(id);
const video = $('video');

let file = null;
let duration = 0;
let clips = []; // { start, end, status }
let saving = false;

function say(text) {
  $('message').textContent = text;
  $('message').hidden = !text;
}

function setRange(start, end) {
  $('start').value = formatTime(start);
  $('end').value = formatTime(end);
}

$('file').onchange = async e => {
  const next = e.target.files[0];
  e.target.value = '';
  if (!next) return;
  if (saving) return say('Wait until saving finishes.');
  if (clips.length && !confirm('Open another video? The clip list will be cleared.')) return;
  say('');
  try {
    const input = new Input({ source: new BlobSource(next), formats: ALL_FORMATS });
    const length = await input.computeDuration();
    input.dispose();
    file = next;
    duration = length;
  } catch {
    return say('This file is not a video format ClipSnap can read.');
  }
  clips = [];
  URL.revokeObjectURL(video.src);
  video.src = URL.createObjectURL(file);
  $('name').textContent = `${file.name} · ${formatTime(duration)}`;
  $('empty').hidden = true;
  $('editor').hidden = false;
  setRange(0, duration);
  render();
};

video.onerror = () => say('No preview: this browser cannot play the format. You can still type times and save clips.');

function readRange() {
  const start = parseTime($('start').value);
  const end = parseTime($('end').value);
  if (start === null || end === null) return say('Type times like 1:23.5');
  // Displayed times are rounded to 0.1 s, so allow that much past the end.
  if (start >= end || start >= duration || end > duration + 0.1) {
    return say('The end must be after the start and inside the video.');
  }
  return { start, end: Math.min(end, duration) };
}

function addClip() {
  if (!file) return;
  const range = readRange();
  if (!range) return;
  say('');
  clips.push({ ...range, status: '' });
  render();
}

function render() {
  $('clips').replaceChildren(...clips.map((clip, i) => {
    const li = document.createElement('li');
    const play = button(`${formatTime(clip.start)} → ${formatTime(clip.end)}`, () => preview(clip));
    const length = document.createElement('small');
    length.textContent = `${formatTime(clip.end - clip.start)} long ${clip.status}`;
    const save = button('Save MP4', () => saveClips([clip]));
    const remove = button('✕', () => { clips.splice(clips.indexOf(clip), 1); render(); });
    remove.title = 'Remove clip';
    save.disabled = remove.disabled = saving;
    li.append(play, length, save, remove);
    return li;
  }));
  $('saveAll').hidden = clips.length < 2;
  $('saveAll').disabled = saving;
}

function button(text, onclick) {
  const b = document.createElement('button');
  b.textContent = text;
  b.onclick = onclick;
  return b;
}

let stopAt = null;
function preview(clip) {
  setRange(clip.start, clip.end);
  stopAt = clip.end;
  video.currentTime = clip.start;
  video.play().catch(() => {});
}
video.ontimeupdate = () => {
  if (stopAt !== null && video.currentTime >= stopAt) { video.pause(); stopAt = null; }
};
video.onpause = () => { stopAt = null; };

async function cut(clip, onProgress) {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    const output = new Output({ format: new Mp4OutputFormat(), target: new BufferTarget() });
    const conversion = await Conversion.init({
      input, output, trim: { start: clip.start, end: clip.end }, showWarnings: false
    });
    // Never save a clip that silently lost its picture or sound.
    const lost = conversion.discardedTracks.filter(d => d.reason !== 'discarded_by_user');
    if (!conversion.isValid || lost.length) {
      const why = lost.map(d => `${d.track.type}: ${d.reason.replaceAll('_', ' ')}`).join(', ');
      throw new Error(`this browser cannot convert the video (${why || 'no usable tracks'})`);
    }
    conversion.onProgress = onProgress;
    await conversion.execute();
    return new Blob([output.target.buffer], { type: 'video/mp4' });
  } finally {
    input.dispose();
  }
}

async function saveClips(list) {
  if (saving) return;
  saving = true;
  say('');
  for (const clip of list) {
    try {
      clip.status = '· saving…';
      render();
      const blob = await cut(clip, p => {
        clip.status = `· saving ${Math.round(p * 100)}%`;
        const li = $('clips').children[clips.indexOf(clip)];
        li.querySelector('small').textContent = `${formatTime(clip.end - clip.start)} long ${clip.status}`;
      });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = clipName(file.name, clips.indexOf(clip), clip.start, clip.end);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      clip.status = '· saved to Downloads';
    } catch (err) {
      clip.status = '· failed';
      say('Could not save the clip: ' + err.message);
    }
    render();
  }
  saving = false;
  render();
}

$('setStart').onclick = () => { $('start').value = formatTime(video.currentTime); };
$('setEnd').onclick = () => { $('end').value = formatTime(video.currentTime); };
$('add').onclick = addClip;
$('saveAll').onclick = () => saveClips([...clips]);

document.addEventListener('keydown', e => {
  if (!file || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.matches('input')) { if (e.key === 'Enter') addClip(); return; }
  // Let Enter and Space keep pressing a focused button.
  if (e.target.matches('button') && (e.code === 'Enter' || e.code === 'Space')) return;
  const jump = { ArrowLeft: -5, ArrowRight: 5, Comma: -0.04, Period: 0.04 }[e.code];
  if (e.code === 'KeyI') $('setStart').click();
  else if (e.code === 'KeyO') $('setEnd').click();
  else if (e.code === 'Enter' || e.code === 'NumpadEnter') addClip();
  else if (e.code === 'Space') video.paused ? video.play() : video.pause();
  else if (jump) video.currentTime = Math.min(duration, Math.max(0, video.currentTime + jump));
  else return;
  e.preventDefault();
});
