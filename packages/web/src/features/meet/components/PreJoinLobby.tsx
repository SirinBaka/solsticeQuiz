import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Mic,
  MicOff,
  AlertCircle,
  Loader2,
  ArrowRight,
  User,
  Lock,
  Clock,
} from 'lucide-react';
import { Button } from '../../../components/Button';
import { Badge } from '../../../components/Badge';
import type { MeetRoomPreview } from '../services/meetClient';
import { meetStorage } from '../services/meetStorage';

export interface MeetLobbyPrefs {
  displayName: string;
  password?: string;
  micEnabled: boolean;
  camEnabled: boolean;
  audioInputId?: string;
  videoInputId?: string;
  audioOutputId?: string;
}

interface PreJoinLobbyProps {
  roomCode: string;
  preview: MeetRoomPreview | null;
  previewError: string | null;
  isJoining: boolean;
  joinError: string | null;
  onJoin: (prefs: MeetLobbyPrefs) => void;
}

export const PreJoinLobby: React.FC<PreJoinLobbyProps> = ({
  roomCode,
  preview,
  previewError,
  isJoining,
  joinError,
  onJoin,
}) => {
  const savedPrefs = meetStorage.getDevicePrefs();
  const [displayName, setDisplayName] = useState(savedPrefs.displayName || '');
  const [password, setPassword] = useState('');
  // Camera & Mic default OFF per spec
  const [micEnabled, setMicEnabled] = useState(false);
  const [camEnabled, setCamEnabled] = useState(false);
  const [audioInputs, setAudioInputs] = useState<MediaDeviceInfo[]>([]);
  const [videoInputs, setVideoInputs] = useState<MediaDeviceInfo[]>([]);
  const [audioOutputs, setAudioOutputs] = useState<MediaDeviceInfo[]>([]);
  const [audioInputId, setAudioInputId] = useState(savedPrefs.audioInputId || '');
  const [videoInputId, setVideoInputId] = useState(savedPrefs.videoInputId || '');
  const [audioOutputId, setAudioOutputId] = useState(savedPrefs.audioOutputId || '');
  const [micLevel, setMicLevel] = useState(0);
  const [permissionError, setPermissionError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const cleanupMedia = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setMicLevel(0);
  };

  useEffect(() => {
    return () => cleanupMedia();
  }, []);

  useEffect(() => {
    if (!camEnabled && !micEnabled) {
      cleanupMedia();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setPermissionError('Trình duyệt không hỗ trợ truy cập thiết bị media.');
      return;
    }

    let cancelled = false;
    const init = async () => {
      try {
        cleanupMedia();
        const stream = await navigator.mediaDevices.getUserMedia({
          video: camEnabled
            ? videoInputId
              ? { deviceId: { exact: videoInputId } }
              : true
            : false,
          audio: micEnabled
            ? audioInputId
              ? { deviceId: { exact: audioInputId } }
              : true
            : false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        setPermissionError(null);

        if (camEnabled && videoRef.current) {
          videoRef.current.srcObject = stream;
        }

        // Mic input level meter
        if (micEnabled && stream.getAudioTracks().length > 0) {
          try {
            const ctx = new AudioContext();
            audioCtxRef.current = ctx;
            const src = ctx.createMediaStreamSource(stream);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            src.connect(analyser);
            const data = new Uint8Array(analyser.frequencyBinCount);
            const tick = () => {
              if (cancelled) return;
              analyser.getByteFrequencyData(data);
              let sum = 0;
              for (let i = 0; i < data.length; i++) sum += data[i];
              const avg = sum / data.length;
              setMicLevel(Math.min(100, Math.round((avg / 128) * 100)));
              rafRef.current = requestAnimationFrame(tick);
            };
            tick();
          } catch {
            // Ignore AudioContext restriction
          }
        }

        const devices = await navigator.mediaDevices.enumerateDevices();
        if (!cancelled) {
          setAudioInputs(devices.filter((d) => d.kind === 'audioinput'));
          setVideoInputs(devices.filter((d) => d.kind === 'videoinput'));
          setAudioOutputs(devices.filter((d) => d.kind === 'audiooutput'));
        }
      } catch {
        if (!cancelled) {
          setPermissionError(
            'Không thể truy cập camera/micro. Bạn vẫn có thể tham gia phòng không cần thiết bị.'
          );
          setCamEnabled(false);
          setMicEnabled(false);
        }
      }
    };

    init();
    return () => {
      cancelled = true;
    };
  }, [camEnabled, micEnabled, audioInputId, videoInputId]);

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    meetStorage.saveDevicePrefs({
      displayName: displayName.trim(),
      audioInputId: audioInputId || undefined,
      videoInputId: videoInputId || undefined,
      audioOutputId: audioOutputId || undefined,
    });
    cleanupMedia();
    onJoin({
      displayName: displayName.trim(),
      password: password.trim() || undefined,
      micEnabled,
      camEnabled,
      audioInputId: audioInputId || undefined,
      videoInputId: videoInputId || undefined,
      audioOutputId: audioOutputId || undefined,
    });
  };

  const modeLabel =
    preview?.mode === 'exam'
      ? 'Exam Room'
      : preview?.mode === 'study'
        ? 'Study Room'
        : 'Meeting';

  return (
    <div className="min-h-dvh bg-[var(--color-background)] flex items-center justify-center p-4">
      <div className="w-full max-w-3xl rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-lg overflow-hidden grid grid-cols-1 md:grid-cols-2">
        {/* Left: Media Preview */}
        <div className="p-5 sm:p-6 bg-[var(--color-background)] border-b md:border-b-0 md:border-r border-[var(--color-border)] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <Badge status="primary">{roomCode}</Badge>
            {preview && <Badge status="purple">{modeLabel}</Badge>}
          </div>

          <div className="relative aspect-video w-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden flex items-center justify-center">
            {camEnabled ? (
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="w-full h-full object-cover -scale-x-100"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-[var(--color-text-secondary)]">
                <div className="w-16 h-16 rounded-full bg-[var(--color-primary)]/15 text-[var(--color-primary-text)] flex items-center justify-center">
                  <User size={28} />
                </div>
                <span className="text-xs font-medium">Camera đang tắt</span>
              </div>
            )}
          </div>

          {/* Controls + Mic Level */}
          <div className="space-y-3">
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setMicEnabled((v) => !v)}
                aria-label={micEnabled ? 'Tắt micro' : 'Bật micro'}
                className={`w-11 h-11 rounded-full border flex items-center justify-center cursor-pointer transition-colors ${
                  micEnabled
                    ? 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text)]'
                    : 'bg-rose-500/15 border-rose-500/40 text-rose-500'
                }`}
              >
                {micEnabled ? <Mic size={18} /> : <MicOff size={18} />}
              </button>
              <button
                type="button"
                onClick={() => setCamEnabled((v) => !v)}
                aria-label={camEnabled ? 'Tắt camera' : 'Bật camera'}
                className={`w-11 h-11 rounded-full border flex items-center justify-center cursor-pointer transition-colors ${
                  camEnabled
                    ? 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text)]'
                    : 'bg-rose-500/15 border-rose-500/40 text-rose-500'
                }`}
              >
                {camEnabled ? <Camera size={18} /> : <CameraOff size={18} />}
              </button>
            </div>

            {micEnabled && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-[var(--color-text-secondary)]">
                  <span>Mức âm thanh micro</span>
                  <span>{micLevel}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[var(--color-surface)] overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-75"
                    style={{ width: `${micLevel}%` }}
                  />
                </div>
              </div>
            )}

            {(audioInputs.length > 0 || videoInputs.length > 0 || audioOutputs.length > 0) && (
              <div className="space-y-1.5">
                {audioInputs.length > 0 && (
                  <select
                    value={audioInputId}
                    onChange={(e) => setAudioInputId(e.target.value)}
                    className="w-full h-8 px-2.5 text-xs rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]"
                  >
                    <option value="">Micro mặc định</option>
                    {audioInputs.map((d) => (
                      <option key={d.deviceId} value={d.deviceId}>
                        {d.label || `Micro ${d.deviceId.slice(0, 6)}`}
                      </option>
                    ))}
                  </select>
                )}
                {videoInputs.length > 0 && (
                  <select
                    value={videoInputId}
                    onChange={(e) => setVideoInputId(e.target.value)}
                    className="w-full h-8 px-2.5 text-xs rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]"
                  >
                    <option value="">Camera mặc định</option>
                    {videoInputs.map((d) => (
                      <option key={d.deviceId} value={d.deviceId}>
                        {d.label || `Camera ${d.deviceId.slice(0, 6)}`}
                      </option>
                    ))}
                  </select>
                )}
                {audioOutputs.length > 0 && (
                  <select
                    value={audioOutputId}
                    onChange={(e) => setAudioOutputId(e.target.value)}
                    className="w-full h-8 px-2.5 text-xs rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]"
                  >
                    <option value="">Loa mặc định</option>
                    {audioOutputs.map((d) => (
                      <option key={d.deviceId} value={d.deviceId}>
                        {d.label || `Loa ${d.deviceId.slice(0, 6)}`}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {permissionError && (
              <div className="text-[11px] text-amber-500 flex items-start gap-1.5">
                <AlertCircle size={13} className="shrink-0 mt-0.5" />
                <span>{permissionError}</span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Join Form */}
        <form onSubmit={handleJoinSubmit} className="p-5 sm:p-6 flex flex-col justify-center space-y-4">
          <div>
            <h1 className="text-xl font-bold text-[var(--color-text)]">
              {preview?.name || 'Sẵn sàng tham gia?'}
            </h1>
            {(preview?.purpose || preview?.maxParticipants) && (
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                {preview.purpose && (
                  <Badge status="info">{preview.purpose}</Badge>
                )}
                {typeof preview.maxParticipants === 'number' && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--color-background)] border border-[var(--color-border)] text-[var(--color-text-secondary)] tabular-nums">
                    {preview.participantCount ?? 0} / {preview.maxParticipants} người
                  </span>
                )}
              </div>
            )}
            {preview?.notes && (
              <div className="mt-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                <strong>Lưu ý:</strong> {preview.notes}
              </div>
            )}
            <p className="text-xs text-[var(--color-text-secondary)] mt-1.5">
              {preview?.accessType === 'approval'
                ? 'Phòng này yêu cầu chủ phòng phê duyệt trước khi vào.'
                : 'Nhập tên hiển thị của bạn để tham gia phòng học.'}
            </p>
            {preview?.muteOnJoin && (
              <p className="text-[11px] text-[var(--color-text-secondary)] mt-1">
                • Micro sẽ mặc định tắt khi bạn vào phòng.
              </p>
            )}
          </div>

          {(previewError || joinError) && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-500 font-medium">
              {joinError || previewError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1">
              Tên hiển thị *
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="VD: Nguyễn Văn A"
              className="w-full h-10 px-3 text-sm rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]"
            />
          </div>

          {preview?.accessType === 'password' && (
            <div>
              <label className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1">
                Mật khẩu phòng *
              </label>
              <div className="relative">
                <Lock
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]"
                />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu..."
                  className="w-full h-10 pl-9 pr-3 text-sm rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]"
                />
              </div>
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={!displayName.trim() || isJoining || Boolean(previewError)}
            className="w-full"
          >
            {isJoining ? (
              <Loader2 size={16} className="animate-spin" />
            ) : preview?.accessType === 'approval' ? (
              <Clock size={16} />
            ) : (
              <ArrowRight size={16} />
            )}
            <span>
              {preview?.accessType === 'approval'
                ? 'Yêu cầu tham gia'
                : 'Tham gia ngay'}
            </span>
          </Button>
        </form>
      </div>
    </div>
  );
};
