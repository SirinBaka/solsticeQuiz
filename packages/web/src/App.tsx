
import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { Layout } from './components/Layout';
import { KahootLoader } from './components/KahootLoader';
import { RouteMotion } from './components/motion/RouteMotion';
import { LandingPage } from './pages/LandingPage';
import { recordTodayAttendance } from './services/dailyAttendanceService';
import { cleanupStaleLocalCaches } from './services/cacheCleanupService';

const Dashboard = lazy(() => import('./pages/Dashboard').then(({ Dashboard }) => ({ default: Dashboard })));
const CreateQuiz = lazy(() => import('./pages/CreateQuiz').then(({ CreateQuiz }) => ({ default: CreateQuiz })));
const EditorPage = lazy(() => import('./pages/EditorPage').then(({ EditorPage }) => ({ default: EditorPage })));
const PublishQuizPage = lazy(() => import('./pages/PublishQuizPage').then(({ PublishQuizPage }) => ({ default: PublishQuizPage })));
const StudentQuizPage = lazy(() => import('./pages/StudentQuizPage').then(({ StudentQuizPage }) => ({ default: StudentQuizPage })));
const StatisticsPage = lazy(() => import('./pages/StatisticsPage').then(({ StatisticsPage }) => ({ default: StatisticsPage })));
const ResultsPage = lazy(() => import('./pages/ResultsPage').then(({ ResultsPage }) => ({ default: ResultsPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then(({ SettingsPage }) => ({ default: SettingsPage })));
const QuizReportPage = lazy(() => import('./pages/QuizReportPage').then(({ QuizReportPage }) => ({ default: QuizReportPage })));
const DocumentManagementPage = lazy(() => import('./pages/DocumentManagementPage').then(({ DocumentManagementPage }) => ({ default: DocumentManagementPage })));
const ExamManagementPage = lazy(() => import('./pages/ExamManagementPage').then(({ ExamManagementPage }) => ({ default: ExamManagementPage })));
const DocumentViewerPage = lazy(() => import('./pages/DocumentViewerPage').then(({ DocumentViewerPage }) => ({ default: DocumentViewerPage })));
const LibraryPage = lazy(() => import('./pages/LibraryPage').then(({ LibraryPage }) => ({ default: LibraryPage })));
const LibraryShareViewerPage = lazy(() => import('./pages/LibraryShareViewerPage').then(({ LibraryShareViewerPage }) => ({ default: LibraryShareViewerPage })));
const ShuffleExamPage = lazy(() => import('./pages/ShuffleExamPage').then(({ ShuffleExamPage }) => ({ default: ShuffleExamPage })));
const MistakeDashboardPage = lazy(() => import('./pages/MistakeDashboardPage').then(({ MistakeDashboardPage }) => ({ default: MistakeDashboardPage })));
const FlashcardPage = lazy(() => import('./pages/FlashcardPage').then(({ FlashcardPage }) => ({ default: FlashcardPage })));
const AttendancePage = lazy(() => import('./pages/AttendancePage').then(({ AttendancePage }) => ({ default: AttendancePage })));
const MeetDashboard = lazy(() => import('./features/meet/pages/MeetDashboard').then(({ MeetDashboard }) => ({ default: MeetDashboard })));
const MeetJoinCodePage = lazy(() => import('./features/meet/pages/MeetJoinCodePage').then(({ MeetJoinCodePage }) => ({ default: MeetJoinCodePage })));
const MeetRoomPage = lazy(() => import('./features/meet/pages/MeetRoomPage').then(({ MeetRoomPage }) => ({ default: MeetRoomPage })));
const LegalPage = lazy(() => import('./pages/LegalPage').then(({ LegalPage }) => ({ default: LegalPage })));
const WikiLayout = lazy(() => import('./pages/wiki/WikiLayout').then(({ WikiLayout }) => ({ default: WikiLayout })));
const WikiHome = lazy(() => import('./pages/wiki/WikiHome').then(({ WikiHome }) => ({ default: WikiHome })));
const WikiArticle = lazy(() => import('./pages/wiki/WikiArticle').then(({ WikiArticle }) => ({ default: WikiArticle })));
const WikiSearch = lazy(() => import('./pages/wiki/WikiSearch').then(({ WikiSearch }) => ({ default: WikiSearch })));

function App() {
  useEffect(() => {
    recordTodayAttendance();
    cleanupStaleLocalCaches();
  }, []);

  return (
    <BrowserRouter>
      <Suspense fallback={<KahootLoader fullscreen />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/legal" element={<LegalPage />} />
          <Route path="/legal/:tab" element={<LegalPage />} />
          <Route path="/wiki" element={<WikiLayout />}>
            <Route index element={<WikiHome />} />
            <Route path="search" element={<WikiSearch />} />
            <Route path="article/:id" element={<WikiArticle />} />
            <Route path="*" element={<WikiArticle />} />
          </Route>
        
          <Route path="/dashboard" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="create" element={<CreateQuiz />} />
            <Route path="ai-generator" element={<Navigate to="/dashboard/create?mode=ai" replace />} />
            <Route path="statistics" element={<StatisticsPage />} />
            <Route path="results" element={<ResultsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="documents" element={<DocumentManagementPage />} />
            <Route path="library" element={<LibraryPage />} />
            <Route path="quizzes" element={<ExamManagementPage />} />
            <Route path="mistakes" element={<MistakeDashboardPage />} />
            <Route path="flashcards" element={<FlashcardPage />} />
            <Route path="attendance" element={<AttendancePage />} />
            <Route path="shuffle" element={<ShuffleExamPage />} />
            <Route path="*" element={
              <div className="flex flex-col items-center justify-center h-full px-3 py-20 text-center text-[var(--color-text-secondary)]">
                <h2 className="text-xl font-bold mb-2">Tính năng đang phát triển</h2>
                <p>Xin lỗi, chức năng này đang được chúng tôi hoàn thiện và sẽ sớm ra mắt!</p>
              </div>
            } />
          </Route>
          <Route path="/create" element={<Navigate to="/dashboard/create" replace />} />
          <Route path="/meet" element={<Layout />}>
            <Route index element={<MeetDashboard />} />
          </Route>
          <Route element={<RouteMotion />}>
            <Route path="/editor/:id" element={<EditorPage />} />
            <Route path="/publish/:id" element={<PublishQuizPage />} />
            <Route path="/report/:id" element={<QuizReportPage />} />
            <Route path="/test/:id" element={<StudentQuizPage />} />
            <Route path="/meet-code" element={<MeetJoinCodePage />} />
            <Route path="/meet/join" element={<MeetJoinCodePage />} />
            <Route path="/meet/:roomCode" element={<MeetRoomPage />} />
            <Route path="/meet/:roomCode/lobby" element={<MeetRoomPage />} />
            <Route path="/share/document/:token" element={<DocumentViewerPage />} />
            <Route path="/share/library/:token" element={<LibraryShareViewerPage />} />
            <Route path="*" element={
              <div className="min-h-dvh flex flex-col items-center justify-center bg-[var(--color-background)] px-4 text-center text-[var(--color-text-secondary)]">
                <h2 className="text-2xl font-bold mb-2">Trang không tồn tại (404)</h2>
                <p className="mb-4">Xin lỗi, đường dẫn bạn đang tìm kiếm không tồn tại.</p>
                <Link to="/" className="text-blue-500 hover:underline">Quay về trang chủ</Link>
              </div>
            } />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
