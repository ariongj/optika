import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { toast } from 'sonner';
import { ArrowRight, CalendarCheck, Camera, CameraOff, Check, Copy, CreditCard, Loader2, LockKeyhole, RefreshCw } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { EyePhoto } from '@/site/look/EyePhoto';
import { useGround, useWide } from '@/site/look/ground';
import { Crumbs } from '@/site/look/openings';
import { PHOTOS, PUPILS } from '@/site/look/photos';
import { Title } from '@/site/look/Title';
import { MIRROR } from '@/site/look/mirror/texts';
import { useDict, useLang } from '@/i18n';
import { cn } from '@/lib/utils';
import { clamp, coverRect, createCameraSession, stopMediaStream, type Point } from '@/site/tryon/pose';
import { createFaceTracker, trackerAssetsLoaded, type FaceLandmarkerResult, type FaceTracker } from '@/site/tryon/tracker';
import { cameraSupport, copyText, describeError, isHandheld, isInAppBrowser, playVideo, videoConstraints, type CameraSupport } from '@/site/tryon/device';
import { InAppNote, StageCard, StageIconButton } from '@/site/tryon/parts';
import { CardAdjust, type CardGuess } from './CardAdjust';
import { PD } from './dict';
import { createSampler, expectedCard, findCardEdges, fromCard, isReading, readFrame, type Hint, type PdResult, type Reading } from './measure';
import '@/site/look/mirror/tryon.css';
import '@/site/look/mirror/pd.css';

type Phase =
  | 'idle'
  | 'insecure'
  | 'unsupported'
  | 'permission'
  | 'loading'
  | 'denied'
  | 'nocamera'
  | 'busy'
  | 'camError'
  | 'trackerError'
  | 'measuring'
  | 'result'
  | 'cardGuide'
  | 'cardLive'
  | 'cardAdjust';
type LiveHint = Hint | 'unsteady' | 'lowLight';
type Goal = 'measure' | 'card';

const HINT_KEY = {
  ok: 'hOk',
  noFace: 'hNoFace',
  multiple: 'hMultiple',
  tooFar: 'hTooFar',
  tooClose: 'hTooClose',
  centre: 'hCentre',
  turn: 'hTurn',
  tilt: 'hTilt',
  level: 'hLevel',
  blink: 'hBlink',
  unsteady: 'hUnsteady',
  lowLight: 'hLowLight',
} as const satisfies Record<LiveHint, string>;

/** detectForVideo failures in a row before the tracker is re-created on the CPU. */
const MAX_DETECT_ERRORS = 3;
/** A GPU tracker that sees no face for this long while the video plays is treated as broken. */
const GPU_EMPTY_MS = 6000;
/** After the countdown, how long to wait for a frame the measurement can be taken from. */
const CARD_WAIT_MS = 3000;
/** The page's gold (it follows the colour chosen in the CMS); the canvas needs it as a value. */
const goldOf = (el: Element) => getComputedStyle(el).getPropertyValue('--lk-gold').trim() || '#d4af37';

/** Rounded rectangle path; a plain one where the browser has no roundRect (Safari before 16). */
const roundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
};

const supportDetail = (support: CameraSupport) =>
  support === 'insecure' ? `isSecureContext = false (${window.location.protocol}//${window.location.host})` : support === 'unsupported' ? 'navigator.mediaDevices.getUserMedia is not available' : null;

export function PdStudio() {
  const t = useDict(PD);
  const tm = useDict(MIRROR);
  const lang = useLang();
  const wide = useWide();
  const num = (v: number) => (Number.isInteger(v) ? String(v) : lang === 'en' ? v.toFixed(1) : v.toFixed(1).replace('.', ','));
  const [lite] = useState(isHandheld);
  const [inApp] = useState(isInAppBrowser);

  const [phase, setPhaseState] = useState<Phase>('idle');
  const phaseRef = useRef<Phase>('idle');
  const setPhase = (p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  };
  const [hint, setHintState] = useState<LiveHint>('noFace');
  const hintRef = useRef<LiveHint>('noFace');
  const [pct, setPct] = useState(0);
  const [count, setCount] = useState(0);
  const [cameraActive, setCameraActive] = useState(false);
  const [videoPaused, setVideoPaused] = useState(false);
  const [loadPct, setLoadPct] = useState<number | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [trackerFail, setTrackerFail] = useState<'load' | 'runtime'>('load');
  const [result, setResult] = useState<PdResult | null>(null);
  const [cardFailed, setCardFailed] = useState(false);
  const [cardBad, setCardBad] = useState(false);
  const [adjust, setAdjust] = useState<{ reading: Reading; guess: CardGuess; edges: { left: number; right: number; found: boolean } } | null>(null);
  const [copied, setCopied] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hudRef = useRef<HTMLCanvasElement>(null);
  /** The frame a result was taken from. Lives only in this canvas: never encoded, stored or sent. */
  const stillRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const trackerRef = useRef<FaceTracker | null>(null);
  const trackerPromise = useRef<Promise<FaceTracker> | null>(null);
  const session = useRef(createCameraSession());
  const mounted = useRef(true);
  const rafRef = useRef(0);
  const goalRef = useRef<Goal>('measure');
  const sampler = useRef(createSampler());
  const lastVideoTime = useRef(-1);
  const lastDetect = useRef(0);
  const lastPlayTry = useRef(0);
  const detectErrors = useRef(0);
  const emptySince = useRef<number | null>(null);
  const preferCpu = useRef(false);
  const recovering = useRef(false);
  const frameCanvas = useRef<HTMLCanvasElement | null>(null);
  const lightCanvas = useRef<HTMLCanvasElement | null>(null);
  const lastLight = useRef(0);
  const lowLight = useRef(false);
  /** What the overlay draws from: the newest reading while live, the one a result came from afterwards. */
  const liveReading = useRef<Reading | null>(null);
  const shownReading = useRef<Reading | null>(null);
  const frameSize = useRef<{ w: number; h: number } | null>(null);
  const progress = useRef(0);
  const liveValue = useRef<number | null>(null);
  const unsteadyUntil = useRef(0);
  const countdownEnd = useRef(0);
  const pctRef = useRef(0);
  const countRef = useRef(0);
  const resultRef = useRef<PdResult | null>(null);
  const liveToken = useRef(0);
  const goldRef = useRef('#d4af37');

  const setHint = (h: LiveHint) => {
    if (hintRef.current === h) return;
    hintRef.current = h;
    setHintState(h);
  };

  /* ---------------------------------------------------------------- overlay drawing */
  const drawHud = () => {
    const canvas = hudRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const GOLD = goldRef.current;
    const now = phaseRef.current;
    const live = now === 'measuring' || now === 'cardLive';
    if (!live && now !== 'result') return;
    const r = live ? liveReading.current : shownReading.current;
    const size = frameSize.current;
    if (!r || !size) {
      if (!live) return;
      // nothing found yet: where the face should go
      ctx.setLineDash([7, 9]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(W / 2, H * 0.47, Math.min(W * 0.3, H * 0.22), Math.min(H * 0.3, W * 0.42), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      return;
    }
    // Frame pixels → stage pixels. The view is mirrored like a mirror, so x is flipped.
    const rect = coverRect(size.w, size.h, W, H);
    const k = rect.w / size.w;
    const map = (p: { x: number; y: number }) => ({ x: W - (rect.x + p.x * k), y: rect.y + p.y * k });
    const A = map(r.right);
    const B = map(r.left);
    const good = now === 'result' || hintRef.current === 'ok' || hintRef.current === 'unsteady';
    const tone = good ? GOLD : 'rgba(255,255,255,0.7)';
    const ring = Math.max(7, (r.irisPx * k) / 2) * 1.35;

    // progress around the face
    if (now === 'measuring') {
      const cx = W - (rect.x + ((r.face.x0 + r.face.x1) / 2) * k);
      const cy = rect.y + ((r.face.y0 + r.face.y1) / 2) * k;
      const rx = ((r.face.x1 - r.face.x0) * k) / 2 + 26;
      const ry = ((r.face.y1 - r.face.y0) * k) / 2 + 30;
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (progress.current > 0) {
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.strokeStyle = GOLD;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress.current);
        ctx.stroke();
        ctx.lineCap = 'butt';
      }
    }

    // where the card goes
    if (now === 'cardLive') {
      const g = expectedCard(r);
      const x = W - (rect.x + g.right * k);
      const y = rect.y + g.top * k;
      const w = (g.right - g.left) * k;
      const h = (g.bottom - g.top) * k;
      ctx.setLineDash([8, 7]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      roundRect(ctx, x, y, w, h, Math.max(4, w * 0.04));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // the caliper: a ring on each iris and a line between the pupils
    const ux = (B.x - A.x) / Math.hypot(B.x - A.x, B.y - A.y);
    const uy = (B.y - A.y) / Math.hypot(B.x - A.x, B.y - A.y);
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 6;
    ctx.strokeStyle = tone;
    ctx.fillStyle = tone;
    ctx.lineWidth = 1.75;
    for (const p of [A, B]) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, ring, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.25, 0, Math.PI * 2);
      ctx.fill();
      for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        ctx.beginPath();
        ctx.moveTo(p.x + Math.cos(a) * (ring + 3), p.y + Math.sin(a) * (ring + 3));
        ctx.lineTo(p.x + Math.cos(a) * (ring + 9), p.y + Math.sin(a) * (ring + 9));
        ctx.stroke();
      }
    }
    ctx.beginPath();
    ctx.moveTo(A.x + ux * ring, A.y + uy * ring);
    ctx.lineTo(B.x - ux * ring, B.y - uy * ring);
    ctx.stroke();
    ctx.shadowBlur = 0;

    const value = now === 'result' ? (resultRef.current ? `${num(resultRef.current.pd)} mm` : null) : now === 'measuring' && liveValue.current != null ? `≈ ${Math.round(liveValue.current)} mm` : null;
    if (value) {
      ctx.font = `700 ${now === 'result' ? 18 : 16}px ${getComputedStyle(stage).fontFamily}`;
      const tw = ctx.measureText(value).width;
      const bw = tw + 24;
      const bh = now === 'result' ? 34 : 30;
      const bx = clamp((A.x + B.x) / 2 - bw / 2, 6, W - bw - 6);
      const by = Math.max(6, Math.min(A.y, B.y) - ring - bh - 12);
      ctx.fillStyle = 'rgba(13,13,13,0.78)';
      ctx.beginPath();
      roundRect(ctx, bx, by, bw, bh, bh / 2);
      ctx.fill();
      ctx.fillStyle = now === 'result' ? GOLD : '#fff';
      ctx.textBaseline = 'middle';
      ctx.fillText(value, bx + 12, by + bh / 2 + 0.5);
    }
  };

  // Keep the overlay in step with the stage when it changes size (rotation, window resize).
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    goldRef.current = goldOf(stage);
    const ro = new ResizeObserver(() => drawHud());
    ro.observe(stage);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // The result (and the language its number is written in) is drawn on the still picture.
  useEffect(() => {
    resultRef.current = result;
    drawHud();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, phase, lang]);

  /* ---------------------------------------------------------------- tracker */
  const ensureTracker = async () => {
    if (!trackerPromise.current) {
      setLoadPct(trackerAssetsLoaded() ? null : 0);
      trackerPromise.current = createFaceTracker('VIDEO', (p) => mounted.current && setLoadPct(Math.round(p * 100)), { delegate: preferCpu.current ? 'CPU' : 'auto', lite: true })
        .then((tracker) => {
          if (!mounted.current) {
            tracker.close();
            throw new Error('closed');
          }
          trackerRef.current = tracker;
          setLoadPct(null);
          return tracker;
        })
        .catch((error) => {
          trackerPromise.current = null;
          if (mounted.current) setLoadPct(null);
          throw error;
        });
    }
    return trackerPromise.current;
  };
  const disposeTracker = () => {
    const old = trackerRef.current;
    trackerRef.current = null;
    trackerPromise.current = null;
    old?.close();
  };

  /* ---------------------------------------------------------------- camera */
  function stopCamera() {
    session.current.cancel();
    recovering.current = false;
    cancelAnimationFrame(rafRef.current);
    stopMediaStream(streamRef.current);
    streamRef.current = null;
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.srcObject = null;
    }
    lastVideoTime.current = -1;
    frameCanvas.current = null;
    liveReading.current = null;
    if (mounted.current) {
      setCameraActive(false);
      setVideoPaused(false);
    }
  }

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      stopCamera();
      disposeTracker();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Average brightness of the face itself (a dark background is fine). */
  const tooDark = (video: HTMLVideoElement, r: Reading, now: number) => {
    if (now - lastLight.current < 600) return lowLight.current;
    lastLight.current = now;
    if (!lightCanvas.current) {
      lightCanvas.current = document.createElement('canvas');
      lightCanvas.current.width = 16;
      lightCanvas.current.height = 16;
    }
    const ctx = lightCanvas.current.getContext('2d', { willReadFrequently: true });
    if (!ctx) return false;
    const fw = r.face.x1 - r.face.x0;
    const fh = r.face.y1 - r.face.y0;
    try {
      ctx.drawImage(video, r.face.x0 + fw * 0.2, r.face.y0 + fh * 0.15, Math.max(2, fw * 0.6), Math.max(2, fh * 0.7), 0, 0, 16, 16);
      const px = ctx.getImageData(0, 0, 16, 16).data;
      let total = 0;
      for (let i = 0; i < px.length; i += 4) total += 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
      lowLight.current = total / (px.length / 4) < 62;
    } catch {
      lowLight.current = false;
    }
    return lowLight.current;
  };

  /** Copies the current video frame into the still canvas and returns its 2D context. */
  const snapshot = (video: HTMLVideoElement) => {
    const still = stillRef.current;
    if (!still) return null;
    still.width = video.videoWidth;
    still.height = video.videoHeight;
    const ctx = still.getContext('2d', { willReadFrequently: true });
    ctx?.drawImage(video, 0, 0, still.width, still.height);
    return ctx;
  };

  const finish = (done: PdResult, r: Reading, video: HTMLVideoElement) => {
    snapshot(video);
    shownReading.current = r;
    stopCamera();
    setCardFailed(false);
    setCopied(false);
    setResult(done);
    setPhase('result');
  };

  const captureCard = (r: Reading, video: HTMLVideoElement) => {
    const ctx = snapshot(video);
    const still = stillRef.current;
    if (!ctx || !still) return;
    const guess = expectedCard(r);
    let edges = { left: guess.left, right: guess.right, found: false };
    try {
      edges = findCardEdges(ctx.getImageData(0, 0, still.width, still.height).data, still.width, still.height, guess);
    } catch {
      /* the markers start where a card is expected */
    }
    // The still picture is now this frame: anything drawn over it has to come from this frame too.
    shownReading.current = r;
    stopCamera();
    setCardBad(false);
    setAdjust({ reading: r, guess, edges });
    setPhase('cardAdjust');
  };

  const onFrame = (res: FaceLandmarkerResult, video: HTMLVideoElement, now: number) => {
    const w = video.videoWidth;
    const h = video.videoHeight;
    const read = readFrame((res.faceLandmarks ?? []) as Point[][], res.facialTransformationMatrixes?.[0]?.data ?? null, w, h);
    const r = isReading(read) ? read : null;
    let live: LiveHint = read.hint;
    if (r && live === 'ok' && tooDark(video, r, now)) live = 'lowLight';
    liveReading.current = r;
    frameSize.current = { w, h };

    if (phaseRef.current === 'measuring') {
      if (r && live === 'ok') {
        const s = sampler.current.add(r, now);
        progress.current = s.progress;
        liveValue.current = s.live;
        if (s.unsteady) unsteadyUntil.current = now + 1600;
        if (s.done) {
          finish(s.done, r, video);
          return false;
        }
      }
      if (live === 'ok' && now < unsteadyUntil.current) live = 'unsteady';
      const p = Math.round(progress.current * 100);
      if (p !== pctRef.current) {
        pctRef.current = p;
        setPct(p);
      }
    } else if (phaseRef.current === 'cardLive') {
      const left = countdownEnd.current - now;
      const n = Math.max(0, Math.ceil(left / 1000));
      if (n !== countRef.current) {
        countRef.current = n;
        setCount(n);
      }
      if (left <= 0) {
        if (r && (live === 'ok' || live === 'blink')) {
          captureCard(r, video);
          return false;
        }
        if (left < -CARD_WAIT_MS) {
          stopCamera();
          setCardFailed(true);
          setPhase('cardGuide');
          return false;
        }
      }
    }
    setHint(live);
    drawHud();
    return true;
  };

  /** Live tracking failed: re-create the tracker on the CPU once (the camera keeps running), then give up honestly. */
  const recoverTracker = async (error: unknown) => {
    cancelAnimationFrame(rafRef.current);
    const token = liveToken.current;
    const tracker = trackerRef.current;
    const back = phaseRef.current;
    const fail = (e: unknown, prefix: string) => {
      console.error('[pd] face tracking stopped', e);
      disposeTracker();
      stopCamera();
      setErrorDetail(describeError(e, prefix));
      setTrackerFail('runtime');
      setPhase('trackerError');
    };
    if (!tracker || tracker.delegate === 'CPU' || preferCpu.current) return fail(error, `MediaPipe ${tracker?.delegate ?? ''}`.trim());
    console.warn('[pd] GPU face tracking failed — switching to the CPU', error);
    preferCpu.current = true;
    recovering.current = true;
    disposeTracker();
    setPhase('loading');
    try {
      await ensureTracker();
    } catch (e) {
      recovering.current = false;
      if (!session.current.current(token) || !mounted.current) return;
      return fail(e, 'MediaPipe CPU');
    }
    recovering.current = false;
    if (!session.current.current(token) || !mounted.current || !streamRef.current) return;
    detectErrors.current = 0;
    emptySince.current = null;
    lastVideoTime.current = -1;
    begin(back === 'cardLive' ? 'card' : 'measure');
  };

  /** CPU tracking reads a 2D-canvas copy of the frame (see the try-on studio: WebGL video uploads are unreliable there). */
  const frameFor = (video: HTMLVideoElement, tracker: FaceTracker): HTMLVideoElement | HTMLCanvasElement => {
    if (tracker.delegate !== 'CPU') return video;
    const canvas = (frameCanvas.current ??= document.createElement('canvas'));
    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return video;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas;
  };

  const trackLoop = () => {
    const video = videoRef.current;
    const tracker = trackerRef.current;
    const live = phaseRef.current === 'measuring' || phaseRef.current === 'cardLive';
    if (!streamRef.current || !live || recovering.current) return;
    const now = performance.now();
    // iOS can pause a live <video> (interruptions, low-power); try to resume it now and then.
    if (video && video.paused && now - lastPlayTry.current > 1500) {
      lastPlayTry.current = now;
      video.play().catch(() => undefined);
    }
    const interval = lite || tracker?.delegate === 'CPU' ? 1000 / 20 : 1000 / 30;
    const fresh = !!video && (video.currentTime !== lastVideoTime.current || now - lastDetect.current > 250);
    if (video && tracker && video.readyState >= 2 && video.videoWidth > 0 && fresh && now - lastDetect.current >= interval) {
      lastVideoTime.current = video.currentTime;
      lastDetect.current = now;
      let res: FaceLandmarkerResult | null = null;
      try {
        res = tracker.detectVideo(frameFor(video, tracker), now);
        detectErrors.current = 0;
      } catch (error) {
        detectErrors.current += 1;
        if (detectErrors.current === 1) console.error('[pd] face tracking failed on a video frame', error);
        if (detectErrors.current >= MAX_DETECT_ERRORS) {
          void recoverTracker(error);
          return;
        }
      }
      if (res) {
        const found = (res.faceLandmarks?.length ?? 0) > 0;
        if (found) emptySince.current = null;
        else emptySince.current ??= now;
        if (!found && tracker.delegate === 'GPU' && !preferCpu.current && !video.paused && now - emptySince.current! > GPU_EMPTY_MS) {
          void recoverTracker(new Error(`GPU delegate returned no face for ${GPU_EMPTY_MS / 1000} s`));
          return;
        }
        if (!onFrame(res, video, now)) return;
      }
    }
    rafRef.current = requestAnimationFrame(trackLoop);
  };

  /** The camera is running and the tracker is ready: start measuring, or start the card countdown. */
  const begin = (goal: Goal) => {
    sampler.current.reset();
    progress.current = 0;
    liveValue.current = null;
    pctRef.current = 0;
    setPct(0);
    hintRef.current = 'noFace';
    setHintState('noFace');
    if (goal === 'card') {
      countdownEnd.current = performance.now() + 3000;
      countRef.current = 3;
      setCount(3);
      setPhase('cardLive');
    } else setPhase('measuring');
    rafRef.current = requestAnimationFrame(trackLoop);
  };

  const startCamera = async (goal: Goal) => {
    const support = cameraSupport();
    if (support !== 'ok') {
      setErrorDetail(supportDetail(support));
      setPhase(support);
      return;
    }
    stopCamera();
    goalRef.current = goal;
    const token = session.current.begin();
    liveToken.current = token;
    setErrorDetail(null);
    setPhase('permission');
    // Permission first: the ~15 MB tracker is only fetched once the visitor has actually allowed the camera.
    const request = (constraints: MediaTrackConstraints | boolean) => navigator.mediaDevices.getUserMedia({ video: constraints, audio: false });
    let stream: MediaStream;
    try {
      try {
        stream = await request(videoConstraints('user', lite));
      } catch (error) {
        // Some Android cameras refuse the size / frame-rate hints, or are still releasing the previous stream.
        const name = (error as DOMException)?.name;
        if (name !== 'OverconstrainedError' && name !== 'NotReadableError' && name !== 'AbortError') throw error;
        console.warn('[pd] camera refused the preferred settings — retrying with defaults', error);
        await new Promise((r) => setTimeout(r, 300));
        if (!session.current.current(token)) throw error;
        stream = await request({ facingMode: { ideal: 'user' } });
      }
    } catch (error) {
      if (!session.current.current(token) || !mounted.current) return;
      const name = (error as DOMException)?.name;
      console.error('[pd] the camera could not start', error);
      setErrorDetail(describeError(error));
      setPhase(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : name === 'NotFoundError' || name === 'OverconstrainedError' ? 'nocamera' : name === 'NotReadableError' ? 'busy' : 'camError');
      return;
    }
    if (!session.current.accept(token, stream) || !mounted.current) {
      stopMediaStream(stream);
      return;
    }
    const video = videoRef.current;
    if (!video) {
      stopMediaStream(stream);
      setErrorDetail('HTMLVideoElement missing');
      setPhase('camError');
      return;
    }
    streamRef.current = stream;
    // iOS needs these as attributes as well as properties before the stream is attached.
    video.muted = true;
    video.playsInline = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.srcObject = stream;
    await playVideo(video);
    if (!session.current.current(token)) return;
    setCameraActive(true);
    stream.getVideoTracks().forEach((track) =>
      track.addEventListener(
        'ended',
        () => {
          if (session.current.current(token)) {
            stopCamera();
            setPhase(resultRef.current ? 'result' : 'idle');
          }
        },
        { once: true },
      ),
    );
    detectErrors.current = 0;
    emptySince.current = null;
    if (!trackerRef.current) setPhase('loading');
    try {
      await ensureTracker();
    } catch (error) {
      if (!session.current.current(token) || !mounted.current) return;
      console.error('[pd] face tracking could not load', error);
      stopCamera();
      setErrorDetail(describeError(error));
      setTrackerFail('load');
      setPhase('trackerError');
      return;
    }
    if (!session.current.current(token) || !mounted.current) return;
    begin(goal);
  };

  const applyCard = (left: number, right: number) => {
    const still = stillRef.current;
    if (!adjust || !still) return;
    const done = fromCard(adjust.reading, left, right, Math.max(still.width, still.height));
    if (!done) {
      setCardBad(true);
      return;
    }
    shownReading.current = adjust.reading;
    frameSize.current = { w: still.width, h: still.height };
    setAdjust(null);
    setCopied(false);
    setResult(done);
    setPhase('result');
  };

  const copyResult = async () => {
    if (!result) return;
    const text = t('copyText', { pd: num(result.pd) });
    if (await copyText(text)) {
      setCopied(true);
      toast.success(t('copied'), { description: text });
    } else toast(text);
  };
  const copyLink = async () => {
    if (await copyText(window.location.href)) toast.success(t('copied'));
    else toast(window.location.href);
  };

  /* ---------------------------------------------------------------- what the stage shows */
  const live = phase === 'measuring' || phase === 'cardLive';
  const idle = phase === 'idle';
  useGround(idle ? 'light' : 'dark', { under: false, wide: 'light' });
  const panelRef = useRef<HTMLElement>(null);
  // Phones: the number stands below the picture. When it comes, both have to be on the screen.
  useEffect(() => {
    const top = phase === 'result' ? panelRef.current?.getBoundingClientRect().top : undefined;
    if (top === undefined || (top > 0 && top < window.innerHeight * 0.75)) return;
    stageRef.current?.scrollIntoView({ block: 'start', behavior: 'auto' });
  }, [phase]);

  const inAppNote = inApp ? <InAppNote onCopy={copyLink} /> : null;
  // While the browser asks and the tracker loads there is time to get ready.
  const prep = (
    <ul className="lk-pd-prep">
      {[t('prep1'), t('prep2'), t('prep3')].map((text) => (
        <li key={text}>{text}</li>
      ))}
    </ul>
  );
  const bookLink = (
    <ButtonLink to="/rezervo" variant={wide ? 'outline' : 'outlineLight'} icon={<CalendarCheck className="h-5 w-5" />}>
      {t('book')}
    </ButtonLink>
  );

  const overlay = (() => {
    if (phase === 'insecure' || phase === 'unsupported')
      return (
        <StageCard
          icon={<LockKeyhole />}
          title={phase === 'insecure' ? t('insecureTitle') : t('unsupportedTitle')}
          text={phase === 'insecure' ? t('insecureText') : t('unsupportedText')}
          detail={errorDetail}
          note={inAppNote}
        >
          <ButtonLink to="/rezervo" icon={<CalendarCheck className="h-5 w-5" />}>
            {t('book')}
          </ButtonLink>
        </StageCard>
      );
    if (phase === 'permission') return <StageCard icon={<Camera />} title={t('waiting')} text={t('introText')} note={prep} />;
    if (phase === 'loading' && !cameraActive)
      return (
        <StageCard icon={<Loader2 className="animate-spin" />} title={t('loading')} text={loadPct != null ? t('loadingHint') : undefined} note={prep}>
          {loadPct != null && (
            <div className="lk-pd-load">
              <i>
                <b style={{ transform: `scaleX(${Math.max(4, loadPct) / 100})` }} />
              </i>
              <span>{loadPct}%</span>
            </div>
          )}
        </StageCard>
      );
    if (phase === 'denied' || phase === 'nocamera' || phase === 'busy' || phase === 'camError' || phase === 'trackerError') {
      const text = { denied: t('deniedText'), nocamera: t('noCamera'), busy: t('cameraBusy'), camError: t('cameraError'), trackerError: trackerFail === 'runtime' ? t('trackerRuntime') : t('trackerError') }[phase];
      return (
        <StageCard
          icon={<CameraOff />}
          tone="alert"
          title={phase === 'denied' ? t('deniedTitle') : phase === 'trackerError' ? (trackerFail === 'runtime' ? t('trackerStoppedTitle') : t('trackerErrorTitle')) : t('cameraErrorTitle')}
          text={text}
          detail={errorDetail}
          note={inAppNote}
        >
          <Button onClick={() => startCamera(goalRef.current)} icon={<RefreshCw className="h-5 w-5" />}>
            {t('retry')}
          </Button>
          {bookLink}
        </StageCard>
      );
    }
    if (phase === 'cardGuide')
      return (
        <div className={cn('lk-try-message', !wide && 'on-dark')} data-ground={wide ? 'white' : 'dark'} data-pd-guide>
          <div className="lk-mirror-in lk-pd-guide m-auto">
            <CardPicture />
            <div>
              <h2>{t('cardTitle')}</h2>
              <p className={cn(cardFailed && 'font-bold text-(--lk-gold) lg:text-(--lk-error)')} role={cardFailed ? 'alert' : undefined}>
                {cardFailed ? t('cardFail') : t('cardText')}
              </p>
              <div className="lk-try-choices">
                <Button onClick={() => startCamera('card')} icon={<Camera className="h-5 w-5" />}>
                  {t('cardStart')}
                </Button>
                <button
                  type="button"
                  className="lk-more max-lg:text-white"
                  onClick={() => {
                    setCardFailed(false);
                    setPhase(result ? 'result' : 'idle');
                  }}
                >
                  {t('cardBack')}
                </button>
              </div>
              <p className="lk-pd-lock">
                <LockKeyhole aria-hidden /> {t('cardPrivacy')}
              </p>
            </div>
          </div>
        </div>
      );
    if (phase === 'cardAdjust' && adjust && stillRef.current)
      return (
        <CardAdjust
          still={stillRef.current}
          reading={adjust.reading}
          guess={adjust.guess}
          edges={adjust.edges}
          bad={cardBad}
          onUse={applyCard}
          onRetake={() => {
            setAdjust(null);
            startCamera('card');
          }}
        />
      );
    return null;
  })();

  const chip = (() => {
    if (phase === 'loading' && cameraActive) return { text: loadPct != null ? `${t('loading')} ${loadPct}%` : t('loading'), tone: 'busy' as const };
    if (videoPaused && live) return { text: t('tapToPlay'), tone: 'warn' as const };
    if (phase === 'measuring') return { text: t(HINT_KEY[hint]), tone: hint === 'ok' ? ('ok' as const) : ('warn' as const), extra: pct > 0 ? `${pct}%` : undefined };
    if (phase === 'cardLive') return { text: hint === 'ok' || hint === 'blink' || hint === 'noFace' ? t('cardCount') : t(HINT_KEY[hint]), tone: hint === 'ok' ? ('ok' as const) : ('warn' as const) };
    return null;
  })();

  const showStill = phase === 'result' || phase === 'cardAdjust' || (phase === 'cardGuide' && !!result);

  const stage = (
    <div
      ref={stageRef}
      data-pd-stage
      data-phase={phase}
      data-hint={live ? hint : undefined}
      data-ground={idle || wide ? 'light' : 'dark'}
      className="lk-pd-stage"
      onClick={() => {
        if (videoPaused) videoRef.current?.play().catch(() => undefined);
      }}
    >
      {/* Always in the DOM, so the stream is never attached to an element React is still creating. */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        disablePictureInPicture
        onPlaying={() => setVideoPaused(false)}
        onPause={() => setVideoPaused(!!streamRef.current)}
        className={cn('absolute inset-0 h-full w-full -scale-x-100 object-cover transition-opacity duration-500', cameraActive ? 'opacity-100' : 'opacity-0')}
      />
      <canvas ref={stillRef} aria-hidden className={cn('absolute inset-0 h-full w-full -scale-x-100 object-cover', showStill && !cameraActive ? 'opacity-100' : 'opacity-0')} />
      <canvas ref={hudRef} aria-hidden className={cn('pointer-events-none absolute inset-0 h-full w-full', (live && cameraActive) || phase === 'result' ? 'opacity-100' : 'opacity-0')} />

      {/* Two points, one distance: her photo gives way to the visitor's own picture, in the same place. */}
      <div className="lk-pd-open" data-away={!idle || undefined} data-gone={cameraActive || showStill || undefined}>
        <EyePhoto photo={PHOTOS.editorial} at={[0.78, 0.36]} atPhone={[0.5, 0.29]} zoom={1.1} zoomPhone={1.16} eager className="absolute! inset-0">
          <span aria-hidden className="lk-pd-line" style={PUPIL_LINE} />
          {PUPILS.map((p) => (
            <span key={p.x} aria-hidden className="lk-pd-point" style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }} />
          ))}
        </EyePhoto>
        {idle && (
          <div className="lk-wrap lk-pd-words" style={{ '--l': Math.max(...tm('pd_title').split('\n').map((l) => l.length)) } as CSSProperties}>
            <Title as="h1" text={tm('pd_title')} />
            <p className="lk-lead lk-large">{t('subtitle')}</p>
            <p className="lk-pd-about lk-small">{t('resultIris')}</p>
            <Button className="btn-hero" onClick={() => startCamera('measure')} icon={<Camera className="h-5 w-5" />}>
              {t('start')}
            </Button>
            <p className="lk-pd-lock">
              <LockKeyhole aria-hidden />
              <span>
                {t('privacy')} <span className="lk-pd-more">{t('noAccount')}.</span>
              </span>
            </p>
            <Crumbs items={[{ label: t('crumb') }]} className="lk-large" />
          </div>
        )}
      </div>

      {phase === 'cardLive' && count > 0 && (
        <div className="lk-pd-count" aria-hidden>
          <span key={count}>{count}</span>
        </div>
      )}

      {overlay}

      {/* status and the way out, on the picture */}
      <div className="lk-pd-foot">
        {chip && (
          <span role="status" aria-live="polite" className="lk-try-chip">
            {chip.tone === 'busy' ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> : <i data-tone={chip.tone} />}
            <span>{chip.text}</span>
            {'extra' in chip && chip.extra && (
              <span className="tabular-nums" aria-hidden>
                {chip.extra}
              </span>
            )}
          </span>
        )}
        {cameraActive && live && (
          <StageIconButton
            label={t('stop')}
            onClick={() => {
              stopCamera();
              setPhase(result ? 'result' : 'idle');
            }}
          >
            <CameraOff />
          </StageIconButton>
        )}
      </div>
      {!idle && <h1 className="sr-only">{tm('pd_title').replace('\n', ' ')}</h1>}
    </div>
  );

  /* ---------------------------------------------------------------- the result, beside (below) the stage */
  return (
    <div className="lk-pd" data-result={result ? true : undefined}>
      {stage}
      {result && (
        <section ref={panelRef} aria-live="polite" data-pd-result data-ground={wide ? 'white' : 'dark'} className={cn('lk-pd-result', !wide && 'on-dark')}>
          <h2>{t('resultEyebrow')}</h2>
          <p className="lk-pd-number">
            <span data-pd-value>{num(result.pd)}</span> <span>mm</span>
          </p>
          <p className="lk-pd-kind">
            {result.method === 'card' ? (
              <>
                <strong>{t('noteBadge')}.</strong> {t('resultCard')}
              </>
            ) : (
              <strong>{t('resultIris')}</strong>
            )}
          </p>
          <p>
            {t('honest')} {t('monoNote')}
          </p>
          <ButtonLink to="/rezervo" className="w-full" icon={<CalendarCheck className="h-5 w-5" />}>
            {t('book')}
          </ButtonLink>
          <div className="lk-pd-again">
            <button type="button" className="lk-more" onClick={() => startCamera('measure')}>
              <RefreshCw /> {t('again')}
            </button>
            <button type="button" className="lk-more" onClick={copyResult}>
              {copied ? <Check /> : <Copy />} {copied ? t('copied') : t('copy')}
            </button>
          </div>
          {result.method === 'iris' && (
            <button
              type="button"
              className="lk-pd-refine"
              onClick={() => {
                setCardFailed(false);
                setPhase('cardGuide');
                stageRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
              }}
            >
              <CreditCard aria-hidden />
              <span>
                <strong>{t('refine')}</strong>
                <span>{t('refineSub')}</span>
              </span>
              <ArrowRight aria-hidden className="lk-row-arrow" />
            </button>
          )}
        </section>
      )}
    </div>
  );
}

/** The line between her pupils, in the measures of the photo (3 : 2): from the first one, as long as the distance, turned. */
const PUPIL_LINE = (() => {
  const [a, b] = PUPILS;
  const dx = b.x - a.x;
  const dy = (b.y - a.y) / PHOTOS.editorial.ratio;
  return { left: `${a.x * 100}%`, top: `${a.y * 100}%`, width: `${Math.hypot(dx, dy) * 100}%`, rotate: `${(Math.atan2(dy, dx) * 180) / Math.PI}deg` };
})();

/** A face with a card held flat above the eyebrows: where the card goes, drawn. */
function CardPicture() {
  return (
    <svg viewBox="50 0 100 118" className="lk-pd-drawing" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M60 38c0-22 18-34 40-34s40 12 40 34v30c0 26-18 46-40 46S60 94 60 68z" />
      <g className="text-(--lk-gold)">
        <rect x="58" y="14" width="84" height="40" rx="3" className="fill-(--lk-black)" />
        <path d="M68 24h22M68 32h14" />
        <path d="M83 84h34" strokeDasharray="3 4" />
      </g>
      <path d="M74 62c5-3 13-3 18 0M108 62c5-3 13-3 18 0M92 100c5 3 11 3 16 0" />
      <circle cx="83" cy="72" r="4.5" />
      <circle cx="117" cy="72" r="4.5" />
    </svg>
  );
}
