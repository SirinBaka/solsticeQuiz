import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type {
  MeetAttendanceRecord,
  MeetChatMessage,
  MeetExamSession,
  MeetLiveQuizSession,
  MeetParticipant,
  MeetRoom,
  MeetStudySession,
  MeetSubmission,
  Question,
  SilentPulseItem,
  SilentPulseType,
  VectorOverlayStroke,
  WhiteboardStroke,
} from '@ltvquiz/shared';
import {
  AlertTriangle,
  BookOpen,
  Clock,
  FileText,
  PenTool,
  Play,
  Presentation,
  Video,
  GraduationCap,
} from 'lucide-react';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { Button } from '../../../components/Button';
import { ExamPanel } from '../../../components/room/ExamPanel';
import { meetClient, type MeetRoomPreview } from '../services/meetClient';
import { meetStorage, type StoredMeetSession } from '../services/meetStorage';
import { PreJoinLobby, type MeetLobbyPrefs } from '../components/PreJoinLobby';
import { MeetInviteModal } from '../components/MeetInviteModal';
import { MeetHeader, type MeetConnectionState } from '../components/MeetHeader';
import { MeetVideoGrid, type MeetLayoutMode, type MeetVideoTile } from '../components/MeetVideoGrid';
import { MeetControlBar } from '../components/MeetControlBar';
import { MeetChatPanel } from '../components/MeetChatPanel';
import { MeetParticipantsPanel } from '../components/MeetParticipantsPanel';
import { StudyPanel } from '../learning/StudyPanel';
import { Whiteboard } from '../learning/Whiteboard';
import { MeetDocumentPanel } from '../learning/MeetDocumentPanel';
import { InteractiveReviewStage } from '../learning/InteractiveReviewStage';
import { WrongQueueSidebar } from '../learning/WrongQueueSidebar';
import { SilentPulseBar } from '../components/SilentPulseBar';
import { PomodoroWidget, type PomodoroState } from '../components/PomodoroWidget';
import {
  buildAttendanceRecords,
  exportAttendanceCsv,
} from '../services/attendanceService';

export const MeetRoomPage: React.FC = () => {
  const { roomCode: rawCode } = useParams<{ roomCode: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const roomCode = (rawCode || '').trim().toUpperCase();

  useDocumentTitle(`Meet - ${roomCode || 'Phòng học'}`);

  const [session, setSession] = useState<StoredMeetSession | null>(() =>
    roomCode ? meetStorage.getSession(roomCode) : null
  );
  const [preview, setPreview] = useState<MeetRoomPreview | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const [room, setRoom] = useState<MeetRoom | null>(null);
  const [participants, setParticipants] = useState<MeetParticipant[]>([]);
  const [me, setMe] = useState<MeetParticipant | null>(null);
  const [studySession, setStudySession] = useState<MeetStudySession | undefined>();
  const [liveQuiz, setLiveQuiz] = useState<MeetLiveQuizSession | undefined>();
  const [examSession, setExamSession] = useState<MeetExamSession | undefined>();
  const [mySubmission, setMySubmission] = useState<MeetSubmission | undefined>();
  const [roomError, setRoomError] = useState<string | null>(null);

  // Exam state
  const [examTitle, setExamTitle] = useState('');
  const [examQuestions, setExamQuestions] = useState<
    Array<Omit<Question, 'correctAnswer' | 'explanation'>>
  >([]);
  const [examAnswers, setExamAnswers] = useState<Record<string, any>>({});
  const [isSubmittingExam, setIsSubmittingExam] = useState(false);

  // Video & UI state
  const [connectionState, setConnectionState] =
    useState<MeetConnectionState>('connecting');
  const [videoFallbackNotice, setVideoFallbackNotice] = useState<string | null>(null);
  const [videoTiles, setVideoTiles] = useState<MeetVideoTile[]>([]);
  const [layout, setLayout] = useState<MeetLayoutMode>('grid');
  const [pinnedKey, setPinnedKey] = useState<string | null>(null);
  const [micOn, setMicOn] = useState(false);
  const [camOn, setCamOn] = useState(false);
  const [screenOn, setScreenOn] = useState(false);
  const [handRaised, setHandRaised] = useState(false);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [participantsOpen, setParticipantsOpen] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [chatMessages, setChatMessages] = useState<MeetChatMessage[]>([]);
  const [wbStrokes, setWbStrokes] = useState<WhiteboardStroke[]>([]);
  const [learningTab, setLearningTab] = useState<
    'video' | 'review' | 'documents' | 'study' | 'whiteboard' | 'exam'
  >('video');
  const [stageQuestion, setStageQuestion] = useState<{
    question: Question;
    index: number;
    examTitle: string;
    examId?: string;
    total: number;
  } | null>(null);
  const [vectorStrokesByQ, setVectorStrokesByQ] = useState<
    Record<string, VectorOverlayStroke[]>
  >({});
  const [laserPoint, setLaserPoint] = useState<{
    questionId: string;
    x: number;
    y: number;
    at: number;
  } | null>(null);
  const [pulses, setPulses] = useState<SilentPulseItem[]>([]);
  const [attendanceMap, setAttendanceMap] = useState<
    Record<string, MeetAttendanceRecord>
  >({});
  const [pollInteractions] = useState<Record<string, number>>({});
  const [bonusPointsByParticipant, setBonusPointsByParticipant] = useState<
    Record<string, number>
  >({});
  const [pomodoroState, setPomodoroState] = useState<PomodoroState>({
    phase: 'focus',
    running: false,
    secondsLeft: 25 * 60,
  });

  const lkRoomRef = useRef<any>(null);
  const prefsRef = useRef<MeetLobbyPrefs | null>(null);
  const answersRef = useRef(examAnswers);
  answersRef.current = examAnswers;
  const chatOpenRef = useRef(chatOpen);
  chatOpenRef.current = chatOpen;
  const wbStrokesRef = useRef(wbStrokes);
  wbStrokesRef.current = wbStrokes;

  useEffect(() => {
    if (searchParams.get('invite') === '1') {
      setInviteOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Load room preview when in Lobby
  useEffect(() => {
    if (!roomCode || session) return;
    let cancelled = false;
    meetClient
      .previewRoom(roomCode)
      .then((res) => {
        if (!cancelled) {
          setPreview(res);
          setPreviewError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setPreviewError(err?.message || 'Không thể tải thông tin phòng.');
      });
    return () => {
      cancelled = true;
    };
  }, [roomCode, session]);

  const fetchState = useCallback(async () => {
    if (!session?.sessionToken) return;
    try {
      const state = await meetClient.getState(session.sessionToken);
      setRoom(state.room);
      setParticipants(state.participants);
      setMe(state.me);
      setHandRaised(state.me.handRaised);
      setStudySession(state.studySession);
      setLiveQuiz(state.liveQuiz);
      setExamSession(state.examSession);
      setMySubmission(state.mySubmission);
      setRoomError(null);

      if (state.room.mode === 'study' && learningTab === 'video') {
        // Keep user's selected tab, no forced override
      }
    } catch (err: any) {
      const msg = err?.message || 'Mất kết nối phòng học.';
      if (msg.includes('không hợp lệ') || msg.includes('bị mời')) {
        meetStorage.clearSession(roomCode);
        setSession(null);
      }
      setRoomError(msg);
    }
  }, [session?.sessionToken, roomCode, learningTab]);

  // Adaptive polling for authoritative state (pauses/slows when tab hidden, stops when ended)
  useEffect(() => {
    if (!session?.sessionToken) return;
    fetchState();
    if (room?.status === 'ended') return;

    const intervalMs = me?.status === 'waiting' ? 2500 : 5000;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchState();
      }
    }, intervalMs);
    return () => clearInterval(timer);
  }, [session?.sessionToken, room?.status, me?.status, fetchState]);

  // Load exam questions when examSession starts running
  useEffect(() => {
    if (!session?.sessionToken || !examSession || examSession.status === 'waiting') return;
    if (examQuestions.length > 0) return;

    let cancelled = false;
    meetClient
      .getExamQuestions(session.sessionToken)
      .then((res) => {
        if (cancelled) return;
        setExamTitle(res.title);
        setExamQuestions(res.questions);
        if (room) {
          const local = meetStorage.getLocalAnswers(room.id, session.participantId);
          setExamAnswers({ ...(res.checkpoint || {}), ...local });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [session?.sessionToken, session?.participantId, examSession, room, examQuestions.length]);

  // Periodic exam checkpoint every 15s
  useEffect(() => {
    if (
      !session?.sessionToken ||
      !examSession ||
      examSession.status !== 'running' ||
      mySubmission
    ) {
      return;
    }
    const timer = setInterval(() => {
      if (navigator.onLine) {
        meetClient.saveExamCheckpoint(session.sessionToken, answersRef.current).catch(() => {});
      }
    }, 15_000);
    return () => clearInterval(timer);
  }, [session?.sessionToken, examSession, mySubmission]);

  const syncLiveKitTiles = useCallback(
    (lkRoom: any, currentParticipants: MeetParticipant[]) => {
      if (!lkRoom) return;
      const byId = new Map(currentParticipants.map((p) => [p.id, p]));
      const tiles: MeetVideoTile[] = [];

      const pushParticipant = (p: any, isLocal: boolean) => {
        const meta = byId.get(p.identity);
        const camPub = Array.from(p.videoTrackPublications?.values?.() || []).find(
          (pub: any) => pub.source !== 'screen_share'
        ) as any;
        const screenPub = Array.from(p.videoTrackPublications?.values?.() || []).find(
          (pub: any) => pub.source === 'screen_share'
        ) as any;
        const micPub = Array.from(p.audioTrackPublications?.values?.() || [])[0] as any;

        tiles.push({
          identity: p.identity,
          name: p.name || meta?.displayName || p.identity,
          role: meta?.role,
          isLocal,
          isMicOn: Boolean(micPub && !micPub.isMuted && micPub.track),
          isCamOn: Boolean(camPub && !camPub.isMuted && camPub.track),
          isSpeaking: Boolean(p.isSpeaking),
          isScreenShare: false,
          handRaised: meta?.handRaised,
          videoTrack: camPub?.track,
          audioTrack: micPub?.track,
        });

        if (screenPub?.track && !screenPub.isMuted) {
          tiles.push({
            identity: p.identity,
            name: p.name || meta?.displayName || p.identity,
            role: meta?.role,
            isLocal,
            isMicOn: false,
            isCamOn: true,
            isSpeaking: false,
            isScreenShare: true,
            videoTrack: screenPub.track,
          });
        }
      };

      if (lkRoom.localParticipant) pushParticipant(lkRoom.localParticipant, true);
      for (const remote of lkRoom.remoteParticipants?.values?.() || []) {
        pushParticipant(remote, false);
      }
      setVideoTiles(tiles);
    },
    []
  );

  // Lazy-load and connect LiveKit ONLY after participant is `joined`
  useEffect(() => {
    if (
      !session?.sessionToken ||
      !room ||
      room.status === 'ended' ||
      me?.status !== 'joined'
    ) {
      return;
    }

    let cancelled = false;
    let lkRoomInstance: any = null;

    const connect = async () => {
      setConnectionState('connecting');
      try {
        const tokenRes = await meetClient.requestToken(session.sessionToken);
        if (cancelled) return;

        if (!tokenRes.available || !tokenRes.token || !tokenRes.url) {
          setConnectionState('exam_only');
          setVideoFallbackNotice(
            tokenRes.reason ||
              'LiveKit chưa được cấu hình. Phòng hoạt động ở chế độ không video.'
          );
          return;
        }

        const lk = await import('livekit-client');
        if (cancelled) return;

        const lkRoom = new lk.Room({
          adaptiveStream: true,
          dynacast: true,
          videoCaptureDefaults: {
            resolution: lk.VideoPresets.h540.resolution,
          },
        });

        const refresh = () => syncLiveKitTiles(lkRoom, participants);
        lkRoom.on(lk.RoomEvent.ParticipantConnected, refresh);
        lkRoom.on(lk.RoomEvent.ParticipantDisconnected, refresh);
        lkRoom.on(lk.RoomEvent.TrackSubscribed, refresh);
        lkRoom.on(lk.RoomEvent.TrackUnsubscribed, refresh);
        lkRoom.on(lk.RoomEvent.TrackMuted, refresh);
        lkRoom.on(lk.RoomEvent.TrackUnmuted, refresh);
        lkRoom.on(lk.RoomEvent.LocalTrackPublished, refresh);
        lkRoom.on(lk.RoomEvent.LocalTrackUnpublished, refresh);
        lkRoom.on(lk.RoomEvent.ActiveSpeakersChanged, refresh);
        lkRoom.on(lk.RoomEvent.Reconnecting, () => setConnectionState('reconnecting'));
        lkRoom.on(lk.RoomEvent.Reconnected, () => setConnectionState('connected'));
        lkRoom.on(lk.RoomEvent.Disconnected, () => setConnectionState('disconnected'));

        lkRoom.on(lk.RoomEvent.DataReceived, (payload: Uint8Array) => {
          try {
            const msg = JSON.parse(new TextDecoder().decode(payload));
            if (msg.type === 'chat' && msg.data) {
              setChatMessages((prev) => [...prev.slice(-199), msg.data]);
              if (!chatOpenRef.current) setUnreadChatCount((c) => c + 1);
            } else if (msg.type === 'wb_stroke' && msg.stroke) {
              setWbStrokes((prev) => [...prev, msg.stroke]);
            } else if (msg.type === 'wb_clear') {
              setWbStrokes([]);
            } else if (msg.type === 'wb_snapshot' && Array.isArray(msg.strokes)) {
              setWbStrokes(msg.strokes);
            } else if (msg.type === 'wb_request_snapshot' && wbStrokesRef.current.length > 0) {
              const bytes = new TextEncoder().encode(
                JSON.stringify({ type: 'wb_snapshot', strokes: wbStrokesRef.current })
              );
              lkRoom.localParticipant?.publishData(bytes, { reliable: true }).catch(() => {});
            } else if (msg.type === 'stage_question' && msg.question) {
              setStageQuestion({
                question: msg.question,
                index: msg.index ?? 0,
                examTitle: msg.examTitle || '',
                total: msg.total ?? 1,
              });
              setLearningTab('review');
            } else if (msg.type === 'vector_stroke' && msg.questionId && msg.stroke) {
              setVectorStrokesByQ((prev) => ({
                ...prev,
                [msg.questionId]: [...(prev[msg.questionId] || []), msg.stroke],
              }));
            } else if (msg.type === 'vector_erase' && msg.questionId && msg.strokeId) {
              setVectorStrokesByQ((prev) => ({
                ...prev,
                [msg.questionId]: (prev[msg.questionId] || []).filter(
                  (s) => s.id !== msg.strokeId
                ),
              }));
            } else if (msg.type === 'vector_clear' && msg.questionId) {
              setVectorStrokesByQ((prev) => ({ ...prev, [msg.questionId]: [] }));
            } else if (msg.type === 'laser_pointer' && msg.questionId) {
              setLaserPoint({
                questionId: msg.questionId,
                x: msg.x,
                y: msg.y,
                at: msg.at || Date.now(),
              });
            } else if (msg.type === 'silent_pulse' && msg.pulse && msg.id) {
              setPulses((prev) => [
                ...prev.filter(
                  (p) =>
                    Date.now() - p.at <= 30000 &&
                    (!msg.participantId || p.participantId !== msg.participantId)
                ).slice(-49),
                {
                  id: msg.id,
                  pulse: msg.pulse,
                  at: msg.at || Date.now(),
                  participantId: msg.participantId,
                  displayName: msg.displayName,
                },
              ]);
            } else if (msg.type === 'silent_pulse_clear') {
              setPulses((prev) =>
                prev.filter(
                  (p) =>
                    (!msg.id || p.id !== msg.id) &&
                    (!msg.participantId || p.participantId !== msg.participantId)
                )
              );
            } else if (
              msg.type === 'pomodoro_sync' &&
              msg.phase &&
              typeof msg.secondsLeft === 'number'
            ) {
              setPomodoroState({
                phase: msg.phase,
                running: Boolean(msg.running),
                secondsLeft: msg.secondsLeft,
              });
            }
          } catch {
            // Ignore malformed payload
          }
        });

        await lkRoom.connect(tokenRes.url, tokenRes.token);
        if (cancelled) {
          lkRoom.disconnect();
          return;
        }

        lkRoomInstance = lkRoom;
        lkRoomRef.current = lkRoom;
        setConnectionState('connected');

        const prefs = prefsRef.current;
        const shouldAutoMute = Boolean(room.settings.muteOnJoin && me?.role !== 'host' && me?.role !== 'cohost');
        if (prefs?.micEnabled && !shouldAutoMute) {
          await lkRoom.localParticipant.setMicrophoneEnabled(true).catch(() => {});
          setMicOn(true);
        }
        if (prefs?.camEnabled) {
          await lkRoom.localParticipant.setCameraEnabled(true).catch(() => {});
          setCamOn(true);
        }
        refresh();

        // Request whiteboard snapshot for late joiners
        if (room.mode === 'study') {
          const reqBytes = new TextEncoder().encode(
            JSON.stringify({ type: 'wb_request_snapshot' })
          );
          lkRoom.localParticipant.publishData(reqBytes, { reliable: true }).catch(() => {});
        }
      } catch {
        if (!cancelled) {
          setConnectionState('exam_only');
          setVideoFallbackNotice(
            'Không thể kết nối LiveKit. Các tính năng học tập/thi vẫn hoạt động bình thường.'
          );
        }
      }
    };

    connect();
    return () => {
      cancelled = true;
      if (lkRoomInstance) lkRoomInstance.disconnect();
      lkRoomRef.current = null;
    };
  }, [session?.sessionToken, room?.id, room?.status, me?.status]);

  // Keep tiles & attendance synced when participants list updates
  useEffect(() => {
    if (lkRoomRef.current) {
      syncLiveKitTiles(lkRoomRef.current, participants);
    }
    if (participants.length > 0) {
      setAttendanceMap((prev) =>
        buildAttendanceRecords(
          prev,
          participants,
          pollInteractions,
          new Date().toISOString(),
          bonusPointsByParticipant
        )
      );
    }
  }, [participants, pollInteractions, bonusPointsByParticipant, syncLiveKitTiles]);

  const handleJoinFromLobby = async (prefs: MeetLobbyPrefs) => {
    prefsRef.current = prefs;
    setIsJoining(true);
    setJoinError(null);
    try {
      const res = await meetClient.joinRoom({
        code: roomCode,
        displayName: prefs.displayName,
        password: prefs.password,
      });
      const stored: StoredMeetSession = {
        roomId: res.room.id,
        code: res.room.code,
        participantId: res.participant.id,
        role: res.participant.role,
        displayName: res.participant.displayName,
        sessionToken: res.sessionToken,
      };
      meetStorage.saveSession(stored);
      meetStorage.addHistory({
        code: res.room.code,
        name: res.room.name,
        mode: res.room.mode,
        role: res.participant.role,
        joinedAt: new Date().toISOString(),
      });
      setSession(stored);
      setRoom(res.room);
      setMe(res.participant);
    } catch (err: any) {
      setJoinError(err?.message || 'Không thể tham gia phòng.');
    } finally {
      setIsJoining(false);
    }
  };

  const handleLeave = async () => {
    if (lkRoomRef.current) {
      lkRoomRef.current.disconnect();
      lkRoomRef.current = null;
    }
    if (session?.sessionToken) {
      await meetClient.leaveRoom(session.sessionToken).catch(() => {});
      meetStorage.clearSession(roomCode);
    }
    navigate('/meet');
  };

  const publishData = async (payload: unknown, reliable = true) => {
    const lkRoom = lkRoomRef.current;
    if (!lkRoom?.localParticipant) return;
    const bytes = new TextEncoder().encode(JSON.stringify(payload));
    await lkRoom.localParticipant.publishData(bytes, { reliable }).catch(() => {});
  };

  if (!session) {
    return (
      <PreJoinLobby
        roomCode={roomCode}
        preview={preview}
        previewError={previewError}
        isJoining={isJoining}
        joinError={joinError}
        onJoin={handleJoinFromLobby}
      />
    );
  }

  // Waiting Room screen (No LiveKit connection yet!)
  if (me?.status === 'waiting') {
    return (
      <div className="min-h-dvh bg-[var(--color-background)] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-center space-y-4 shadow-lg">
          <Clock size={32} className="mx-auto text-[var(--color-primary-text)]" />
          <h1 className="text-lg font-bold text-[var(--color-text)]">
            Đang chờ chủ phòng phê duyệt
          </h1>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Bạn đang ở phòng chờ của <strong>{room?.name || roomCode}</strong>. Kết nối video sẽ tự động bật khi Host duyệt yêu cầu.
          </p>
          <Button variant="secondary" size="md" onClick={handleLeave}>
            Rời phòng chờ
          </Button>
        </div>
      </div>
    );
  }

  const isMod = me?.role === 'host' || me?.role === 'cohost';
  const isMainHost = me?.role === 'host';
  const hasMedia = connectionState === 'connected';
  const showLearningSplit = room?.mode === 'study' || room?.mode === 'exam';

  return (
    <div className="h-dvh bg-[var(--color-background)] flex flex-col overflow-hidden">
      {room && (
        <MeetHeader
          room={room}
          participantCount={participants.filter((p) => p.status === 'joined').length}
          connectionState={connectionState}
          isHost={isMainHost}
          onOpenInvite={() => setInviteOpen(true)}
          onEndMeeting={() =>
            meetClient.endRoom(session.sessionToken).then(fetchState).catch(() => {})
          }
        />
      )}

      {(videoFallbackNotice || roomError) && (
        <div className="px-4 py-1.5 bg-[var(--color-surface)] border-b border-[var(--color-border)] text-xs text-amber-500 flex items-center gap-2">
          <AlertTriangle size={13} />
          <span>{roomError || videoFallbackNotice}</span>
        </div>
      )}

      {/* Mode Switcher Tabs for Study/Exam/Documents */}
      <div className="px-4 py-1.5 border-b border-[var(--color-border)] bg-[var(--color-surface)] flex items-center gap-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setLearningTab('video')}
          className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
            learningTab === 'video'
              ? 'bg-[var(--color-primary)] text-white'
              : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
          }`}
        >
          <Video size={13} />
          <span>Video</span>
        </button>

        <button
          type="button"
          onClick={() => setLearningTab('review')}
          className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
            learningTab === 'review'
              ? 'bg-[var(--color-primary)] text-white'
              : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
          }`}
        >
          <Presentation size={13} />
          <span>Chữa bài</span>
        </button>

        <button
          type="button"
          onClick={() => setLearningTab((prev) => (prev === 'documents' ? 'video' : 'documents'))}
          className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
            learningTab === 'documents'
              ? 'bg-[var(--color-primary)] text-white'
              : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
          }`}
        >
          <FileText size={13} />
          <span>Tài liệu</span>
        </button>

        {room?.settings.allowWhiteboard !== false && (
          <button
            type="button"
            onClick={() => setLearningTab((prev) => (prev === 'whiteboard' ? 'video' : 'whiteboard'))}
            className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              learningTab === 'whiteboard'
                ? 'bg-[var(--color-primary)] text-white'
                : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
            }`}
          >
            <PenTool size={13} />
            <span>Bảng trắng</span>
          </button>
        )}

        {showLearningSplit && room?.mode === 'study' && (
          <button
            type="button"
            onClick={() => setLearningTab('study')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              learningTab === 'study'
                ? 'bg-[var(--color-primary)] text-white'
                : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
            }`}
          >
            <BookOpen size={13} />
            <span>Bài tập / Live Quiz</span>
          </button>
        )}

        {showLearningSplit && room?.mode === 'exam' && (
          <button
            type="button"
            onClick={() => setLearningTab('exam')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              learningTab === 'exam'
                ? 'bg-[var(--color-primary)] text-white'
                : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
            }`}
          >
            <GraduationCap size={13} />
            <span>Bài thi</span>
          </button>
        )}

        <div className="ml-auto flex items-center gap-2 shrink-0">
          <PomodoroWidget
            isModerator={isMod}
            state={pomodoroState}
            onChangeState={(next) => {
              setPomodoroState(next);
              publishData({
                type: 'pomodoro_sync',
                phase: next.phase,
                running: next.running,
                secondsLeft: next.secondsLeft,
              });
            }}
          />
          <SilentPulseBar pulses={pulses} />
        </div>
      </div>

      {/* Main Workspace */}
      <main className="flex-1 flex flex-col lg:flex-row gap-3 p-3 overflow-hidden min-h-0">
        {/* Video Area */}
        <div
          className={`min-w-0 min-h-0 flex-1 ${
            learningTab !== 'video' ? 'hidden lg:flex lg:max-w-[42%]' : 'flex'
          } flex-col`}
        >
          {hasMedia ? (
            <MeetVideoGrid
              tiles={videoTiles}
              layout={layout}
              pinnedKey={pinnedKey}
              onTogglePin={(k) => setPinnedKey((prev) => (prev === k ? null : k))}
            />
          ) : (
            <div className="flex-1 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-center p-6 text-center text-xs text-[var(--color-text-secondary)]">
              {room?.status === 'ended'
                ? 'Cuộc họp đã kết thúc.'
                : 'Đang hoạt động ở chế độ không video.'}
            </div>
          )}
        </div>

        {/* Learning / Document Split Area */}
        {learningTab !== 'video' && (
          <div className="flex-1 min-w-0 min-h-0 flex flex-col">
            {learningTab === 'review' && (
              <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3">
                <InteractiveReviewStage
                  isModerator={isMod}
                  question={stageQuestion?.question || null}
                  questionIndex={stageQuestion?.index ?? 0}
                  totalQuestions={stageQuestion?.total ?? 0}
                  examTitle={stageQuestion?.examTitle || ''}
                  examId={stageQuestion?.examId}
                  strokes={
                    stageQuestion ? vectorStrokesByQ[stageQuestion.question.id] || [] : []
                  }
                  laserPoint={
                    stageQuestion && laserPoint?.questionId === stageQuestion.question.id
                      ? laserPoint
                      : null
                  }
                  onEmitStroke={(stroke) => {
                    if (!stageQuestion) return;
                    const qId = stageQuestion.question.id;
                    setVectorStrokesByQ((prev) => ({
                      ...prev,
                      [qId]: [...(prev[qId] || []), stroke],
                    }));
                    publishData({ type: 'vector_stroke', questionId: qId, stroke });
                  }}
                  onEraseStroke={(strokeId) => {
                    if (!stageQuestion) return;
                    const qId = stageQuestion.question.id;
                    setVectorStrokesByQ((prev) => ({
                      ...prev,
                      [qId]: (prev[qId] || []).filter((s) => s.id !== strokeId),
                    }));
                    publishData({ type: 'vector_erase', questionId: qId, strokeId });
                  }}
                  onClearStrokes={() => {
                    if (!stageQuestion) return;
                    const qId = stageQuestion.question.id;
                    setVectorStrokesByQ((prev) => ({ ...prev, [qId]: [] }));
                    publishData({ type: 'vector_clear', questionId: qId });
                  }}
                  onEmitLaser={(x, y) => {
                    if (!stageQuestion) return;
                    const qId = stageQuestion.question.id;
                    const at = Date.now();
                    setLaserPoint({ questionId: qId, x, y, at });
                    publishData({ type: 'laser_pointer', questionId: qId, x, y, at }, false);
                  }}
                />
                {isMod && (
                  <WrongQueueSidebar
                    activeQuestionId={stageQuestion?.question.id}
                    onSelectQuestion={(payload) => {
                      setStageQuestion(payload);
                      publishData({
                        type: 'stage_question',
                        question: payload.question,
                        index: payload.index,
                        examTitle: payload.examTitle,
                        total: payload.total,
                      });
                    }}
                  />
                )}
              </div>
            )}

            {learningTab === 'documents' && (
              <MeetDocumentPanel
                onClose={() => setLearningTab('video')}
                strokesByDoc={vectorStrokesByQ}
                laserPoint={
                  laserPoint
                    ? {
                        docKey: laserPoint.questionId,
                        x: laserPoint.x,
                        y: laserPoint.y,
                        at: laserPoint.at,
                      }
                    : null
                }
                onEmitStroke={(docKey, stroke) => {
                  setVectorStrokesByQ((prev) => ({
                    ...prev,
                    [docKey]: [...(prev[docKey] || []), stroke],
                  }));
                  publishData({ type: 'vector_stroke', questionId: docKey, stroke });
                }}
                onEraseStroke={(docKey, strokeId) => {
                  setVectorStrokesByQ((prev) => ({
                    ...prev,
                    [docKey]: (prev[docKey] || []).filter((s) => s.id !== strokeId),
                  }));
                  publishData({ type: 'vector_erase', questionId: docKey, strokeId });
                }}
                onClearStrokes={(docKey) => {
                  setVectorStrokesByQ((prev) => ({ ...prev, [docKey]: [] }));
                  publishData({ type: 'vector_clear', questionId: docKey });
                }}
                onEmitLaser={(docKey, x, y) => {
                  const at = Date.now();
                  setLaserPoint({ questionId: docKey, x, y, at });
                  publishData({ type: 'laser_pointer', questionId: docKey, x, y, at }, false);
                }}
              />
            )}

            {learningTab === 'study' && (
              <StudyPanel
                sessionToken={session.sessionToken}
                isModerator={isMod}
                studySession={studySession}
                liveQuiz={liveQuiz}
                onRefreshState={fetchState}
              />
            )}

            {learningTab === 'whiteboard' && (
              <Whiteboard
                canDraw={isMod || Boolean(room?.settings.whiteboardCollaborative)}
                strokes={wbStrokes}
                authorId={session.participantId}
                onEmitStroke={(stroke) => {
                  setWbStrokes((prev) => [...prev, stroke]);
                  publishData({ type: 'wb_stroke', stroke });
                }}
                onClearBoard={() => {
                  setWbStrokes([]);
                  publishData({ type: 'wb_clear' });
                }}
              />
            )}

            {learningTab === 'exam' && (
              <>
                {examSession?.status === 'waiting' ? (
                  <div className="flex-1 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 flex flex-col items-center justify-center text-center gap-3">
                    <Clock size={28} className="text-[var(--color-primary-text)]" />
                    <h3 className="text-base font-bold text-[var(--color-text)]">
                      Bài thi chưa bắt đầu
                    </h3>
                    {isMod && (
                      <Button
                        variant="primary"
                        size="md"
                        onClick={() =>
                          meetClient
                            .startExam(session.sessionToken, { durationMinutes: 45 })
                            .then(fetchState)
                        }
                      >
                        <Play size={14} />
                        <span>Bắt đầu thi ngay</span>
                      </Button>
                    )}
                  </div>
                ) : mySubmission ? (
                  <div className="flex-1 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 flex flex-col items-center justify-center text-center gap-2">
                    <h3 className="text-lg font-bold text-[var(--color-text)]">
                      Đã nộp bài!
                    </h3>
                    <div className="text-3xl font-black text-[var(--color-primary-text)]">
                      {mySubmission.score.toFixed(2)} / {mySubmission.totalPoints.toFixed(2)}
                    </div>
                  </div>
                ) : (
                  <ExamPanel
                    title={examTitle || room?.name || 'Bài thi trực tuyến'}
                    questions={examQuestions}
                    answers={examAnswers}
                    deadlineAt={examSession?.deadlineAt}
                    isOffline={!navigator.onLine}
                    isSubmitting={isSubmittingExam}
                    isReadOnly={isMod}
                    onChangeAnswer={(qId, val) => {
                      setExamAnswers((prev) => {
                        const next = { ...prev, [qId]: val };
                        if (room) {
                          meetStorage.saveLocalAnswers(room.id, session.participantId, next);
                        }
                        return next;
                      });
                    }}
                    onSubmit={async () => {
                      setIsSubmittingExam(true);
                      try {
                        const res = await meetClient.submitExam(
                          session.sessionToken,
                          answersRef.current
                        );
                        setMySubmission(res.submission);
                        fetchState();
                      } finally {
                        setIsSubmittingExam(false);
                      }
                    }}
                  />
                )}
              </>
            )}
          </div>
        )}

        {/* Chat & Participants Drawers */}
        {chatOpen && room && (
          <MeetChatPanel
            messages={chatMessages}
            canChat={room.settings.allowChat}
            onSend={(text) => {
              const msg: MeetChatMessage = {
                id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                senderId: session.participantId,
                senderName: me?.displayName || 'Tôi',
                text,
                sentAt: new Date().toISOString(),
              };
              setChatMessages((prev) => [...prev.slice(-199), msg]);
              publishData({ type: 'chat', data: msg });
            }}
            onClose={() => setChatOpen(false)}
          />
        )}

        {participantsOpen && room && me && (
          <MeetParticipantsPanel
            room={room}
            participants={participants}
            me={me}
            onApprove={(pid, all) =>
              meetClient.approveParticipant(session.sessionToken, pid, all).then(fetchState)
            }
            onReject={(pid) =>
              meetClient.rejectParticipant(session.sessionToken, pid).then(fetchState)
            }
            onModerate={(action, targetId) =>
              meetClient
                .moderate(session.sessionToken, { action, targetParticipantId: targetId })
                .then(fetchState)
            }
            onUpdateSettings={(patch) =>
              meetClient.updateSettings(session.sessionToken, patch).then(fetchState)
            }
            onExportAttendance={
              isMod
                ? () => exportAttendanceCsv(room.name, Object.values(attendanceMap))
                : undefined
            }
            bonusPointsByParticipant={bonusPointsByParticipant}
            onAddBonusPoint={
              isMod
                ? (participantId) =>
                    setBonusPointsByParticipant((prev) => ({
                      ...prev,
                      [participantId]: (prev[participantId] || 0) + 1,
                    }))
                : undefined
            }
            pulses={pulses}
            onDismissPulse={
              isMod
                ? (pulseId, participantId) => {
                    setPulses((prev) =>
                      prev.filter(
                        (p) =>
                          p.id !== pulseId &&
                          (!participantId || p.participantId !== participantId)
                      )
                    );
                    publishData({ type: 'silent_pulse_clear', id: pulseId, participantId });
                  }
                : undefined
            }
            onClose={() => setParticipantsOpen(false)}
          />
        )}
      </main>

      {/* Bottom Floating Control Bar */}
      <div className="p-2.5 flex justify-center">
        <MeetControlBar
          hasMedia={hasMedia}
          micOn={micOn}
          camOn={camOn}
          screenOn={screenOn}
          handRaised={handRaised}
          canScreenShare={room?.settings.allowScreenShare !== false}
          canChat={room?.settings.allowChat !== false}
          canRaiseHand={room?.settings.allowRaiseHand !== false}
          unreadChatCount={unreadChatCount}
          chatOpen={chatOpen}
          participantsOpen={participantsOpen}
          layout={layout}
          onToggleMic={async () => {
            const lk = lkRoomRef.current;
            if (!lk) return;
            const next = !micOn;
            await lk.localParticipant.setMicrophoneEnabled(next).catch(() => {});
            setMicOn(next);
            syncLiveKitTiles(lk, participants);
          }}
          onToggleCam={async () => {
            const lk = lkRoomRef.current;
            if (!lk) return;
            const next = !camOn;
            await lk.localParticipant.setCameraEnabled(next).catch(() => {});
            setCamOn(next);
            syncLiveKitTiles(lk, participants);
          }}
          onToggleScreen={async () => {
            const lk = lkRoomRef.current;
            if (!lk) return;
            const next = !screenOn;
            try {
              await lk.localParticipant.setScreenShareEnabled(next);
              setScreenOn(next);
              syncLiveKitTiles(lk, participants);
            } catch {
              setScreenOn(false);
            }
          }}
          onToggleHand={() => {
            const next = !handRaised;
            setHandRaised(next);
            meetClient
              .moderate(session.sessionToken, { action: 'toggle_hand', handRaised: next })
              .then(fetchState)
              .catch(() => {});
          }}
          onToggleChat={() => {
            setChatOpen((v) => !v);
            setUnreadChatCount(0);
          }}
          onToggleParticipants={() => setParticipantsOpen((v) => !v)}
          onCycleLayout={() =>
            setLayout((l) =>
              l === 'grid' ? 'spotlight' : l === 'spotlight' ? 'sidebar' : 'grid'
            )
          }
          onLeave={handleLeave}
          onSendPulse={(pulse: SilentPulseType) => {
            const id = `sp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
            const at = Date.now();
            setPulses((prev) => [
              ...prev.filter(
                (p) =>
                  at - p.at <= 30000 && p.participantId !== session.participantId
              ).slice(-49),
              {
                id,
                pulse,
                at,
                participantId: session.participantId,
                displayName: session.displayName,
              },
            ]);
            publishData({
              type: 'silent_pulse',
              pulse,
              id,
              at,
              participantId: session.participantId,
              displayName: session.displayName,
            });
          }}
        />
      </div>

      {room && (
        <MeetInviteModal
          isOpen={inviteOpen}
          onClose={() => setInviteOpen(false)}
          roomCode={room.code}
          roomName={room.name}
        />
      )}
    </div>
  );
};
