import * as XLSX from "xlsx";
import type { Attempt, Quiz } from "@ltvquiz/shared";
import { downloadBlob } from "./exportService";
import { evaluateQuestionAnswer } from "./studentExportHelper";

export interface ExamResultRowData {
  stt: number;
  studentName: string;
  studentClass: string;
  score: number;
  totalPoints: number;
  correctCount: number;
  wrongCount: number;
  totalQuestions: number;
  examCode: string;
  timeSpent: number;
  submittedAt: string;
  quizTitle: string;
}

export function countAttemptCorrectWrong(
  quiz: Quiz | undefined,
  attempt: Attempt,
): { correctCount: number; wrongCount: number; totalQuestions: number } {
  if (!quiz || !Array.isArray(quiz.questions) || quiz.questions.length === 0) {
    return { correctCount: 0, wrongCount: 0, totalQuestions: 0 };
  }

  let correctCount = 0;
  for (const question of quiz.questions) {
    const evaluation = evaluateQuestionAnswer(question, attempt.answers?.[question.id]);
    if (evaluation.isCorrect) {
      correctCount++;
    }
  }

  const totalQuestions = quiz.questions.length;
  return {
    correctCount,
    wrongCount: totalQuestions - correctCount,
    totalQuestions,
  };
}

export function buildExamResultsRows(quiz: Quiz, attempts: Attempt[]): ExamResultRowData[] {
  return attempts.map((attempt, index) => {
    const { correctCount, wrongCount, totalQuestions } = countAttemptCorrectWrong(quiz, attempt);
    return {
      stt: index + 1,
      studentName: attempt.studentName || "Học sinh Ẩn danh",
      studentClass: attempt.studentClass || "—",
      score: Number(attempt.score.toFixed(2)),
      totalPoints: Number(attempt.totalPoints.toFixed(2)),
      correctCount,
      wrongCount,
      totalQuestions,
      examCode: attempt.examCode || "—",
      timeSpent: attempt.timeSpent,
      submittedAt: new Date(attempt.createdAt).toLocaleString("vi-VN"),
      quizTitle: quiz.title,
    };
  });
}

function buildClassSummarySheet(rows: ExamResultRowData[]): XLSX.WorkSheet {
  const groups = new Map<
    string,
    { count: number; totalScore: number; totalCorrect: number; totalWrong: number }
  >();

  for (const row of rows) {
    const className = row.studentClass && row.studentClass !== "—" ? row.studentClass : "Chưa phân lớp";
    const current = groups.get(className) ?? {
      count: 0,
      totalScore: 0,
      totalCorrect: 0,
      totalWrong: 0,
    };
    current.count += 1;
    current.totalScore += row.score;
    current.totalCorrect += row.correctCount;
    current.totalWrong += row.wrongCount;
    groups.set(className, current);
  }

  const aoa: (string | number)[][] = [
    ["STT", "Lớp", "Số lượng học sinh", "Điểm trung bình", "Tổng câu đúng", "Tổng câu sai"],
  ];

  let idx = 1;
  for (const [className, stats] of groups.entries()) {
    const avg = stats.count > 0 ? Number((stats.totalScore / stats.count).toFixed(2)) : 0;
    aoa.push([idx++, className, stats.count, avg, stats.totalCorrect, stats.totalWrong]);
  }

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = [
    { wch: 6 },
    { wch: 20 },
    { wch: 20 },
    { wch: 18 },
    { wch: 16 },
    { wch: 16 },
  ];
  return ws;
}

export function buildExamResultsWorkbook(quiz: Quiz, attempts: Attempt[]): XLSX.WorkBook {
  const rows = buildExamResultsRows(quiz, attempts);
  const averageScore =
    rows.length > 0
      ? Number((rows.reduce((sum, r) => sum + r.score, 0) / rows.length).toFixed(2))
      : 0;

  const headerRow = [
    "STT",
    "Tên học sinh",
    "Lớp",
    "Điểm số",
    "Thang điểm",
    "Số câu đúng",
    "Số câu sai",
    "Tổng số câu",
    "Mã đề",
    "Thời gian làm (giây)",
    "Ngày nộp",
  ];

  const dataRows = rows.map((r) => [
    r.stt,
    r.studentName,
    r.studentClass,
    r.score,
    r.totalPoints,
    r.correctCount,
    r.wrongCount,
    r.totalQuestions,
    r.examCode,
    r.timeSpent,
    r.submittedAt,
  ]);

  const sheetAoa: (string | number)[][] = [
    [`BẢNG KẾT QUẢ ĐỀ THI: ${quiz.title}`],
    [
      `Số lượng bài làm: ${rows.length}`,
      `Tổng số câu hỏi: ${quiz.questions.length}`,
      `Điểm trung bình: ${averageScore}`,
    ],
    [],
    headerRow,
    ...dataRows,
  ];

  const mainSheet = XLSX.utils.aoa_to_sheet(sheetAoa);
  mainSheet["!cols"] = [
    { wch: 6 },
    { wch: 26 },
    { wch: 14 },
    { wch: 12 },
    { wch: 12 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 12 },
    { wch: 20 },
    { wch: 22 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, mainSheet, "Kết quả thi");
  XLSX.utils.book_append_sheet(wb, buildClassSummarySheet(rows), "Thống kê theo lớp");
  return wb;
}

function sanitizeFileName(raw: string): string {
  return (
    raw
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9_-]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 60) || "De_thi"
  );
}

function writeWorkbookAndDownload(wb: XLSX.WorkBook, filename: string): void {
  const wbArray = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  const blob = new Blob([wbArray], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  downloadBlob(blob, filename);
}

export function exportExamResultsToXlsx(quiz: Quiz, attempts: Attempt[]): void {
  const wb = buildExamResultsWorkbook(quiz, attempts);
  const cleanTitle = sanitizeFileName(quiz.title);
  const dateStr = new Date().toISOString().slice(0, 10);
  writeWorkbookAndDownload(wb, `Ket_qua_${cleanTitle}_${dateStr}.xlsx`);
}

export function exportAttemptListToXlsx(
  attempts: Attempt[],
  quizzes: Quiz[],
  filenamePrefix: string = "Ket_qua_thi",
): void {
  const quizMap = new Map<string, Quiz>();
  for (const q of quizzes) {
    quizMap.set(q.id, q);
  }

  const rows: ExamResultRowData[] = attempts.map((attempt, index) => {
    const quiz = quizMap.get(attempt.quizId);
    const { correctCount, wrongCount, totalQuestions } = countAttemptCorrectWrong(quiz, attempt);
    return {
      stt: index + 1,
      studentName: attempt.studentName || "Học sinh Ẩn danh",
      studentClass: attempt.studentClass || "—",
      score: Number(attempt.score.toFixed(2)),
      totalPoints: Number(attempt.totalPoints.toFixed(2)),
      correctCount,
      wrongCount,
      totalQuestions,
      examCode: attempt.examCode || "—",
      timeSpent: attempt.timeSpent,
      submittedAt: new Date(attempt.createdAt).toLocaleString("vi-VN"),
      quizTitle: quiz?.title || "Bài kiểm tra",
    };
  });

  const headerRow = [
    "STT",
    "Tên học sinh",
    "Lớp",
    "Đề thi",
    "Điểm số",
    "Thang điểm",
    "Số câu đúng",
    "Số câu sai",
    "Tổng số câu",
    "Mã đề",
    "Thời gian làm (giây)",
    "Ngày nộp",
  ];

  const dataRows = rows.map((r) => [
    r.stt,
    r.studentName,
    r.studentClass,
    r.quizTitle,
    r.score,
    r.totalPoints,
    r.correctCount,
    r.wrongCount,
    r.totalQuestions,
    r.examCode,
    r.timeSpent,
    r.submittedAt,
  ]);

  const mainSheet = XLSX.utils.aoa_to_sheet([
    [`DANH SÁCH KẾT QUẢ THI (Tổng số lượng: ${rows.length} bài làm)`],
    [],
    headerRow,
    ...dataRows,
  ]);
  mainSheet["!cols"] = [
    { wch: 6 },
    { wch: 26 },
    { wch: 14 },
    { wch: 30 },
    { wch: 12 },
    { wch: 12 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 12 },
    { wch: 20 },
    { wch: 22 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, mainSheet, "Kết quả thi");
  XLSX.utils.book_append_sheet(wb, buildClassSummarySheet(rows), "Thống kê theo lớp");

  const dateStr = new Date().toISOString().slice(0, 10);
  writeWorkbookAndDownload(wb, `${sanitizeFileName(filenamePrefix)}_${dateStr}.xlsx`);
}
