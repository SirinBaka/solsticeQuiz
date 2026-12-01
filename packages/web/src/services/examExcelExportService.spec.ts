import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import type { Attempt, Quiz } from "@ltvquiz/shared";
import {
  buildExamResultsRows,
  buildExamResultsWorkbook,
  countAttemptCorrectWrong,
} from "./examExcelExportService";

const mockQuiz: Quiz = {
  id: "quiz_1",
  title: "Kiểm tra Toán 12",
  description: "",
  status: "published",
  createdAt: "2026-12-01T08:00:00.000Z",
  updatedAt: "2026-12-01T08:00:00.000Z",
  settings: {
    timeLimit: 45,
    shuffleQuestions: false,
    shuffleOptions: false,
    showResults: "immediately",
    allowReview: true,
    maxAttempts: 1,
  },
  questions: [
    {
      id: "q1",
      type: "multiple_choice",
      question: [{ type: "text", content: "1 + 1 = ?" }],
      options: [
        { id: "o1", label: "A", content: [{ type: "text", content: "1" }] },
        { id: "o2", label: "B", content: [{ type: "text", content: "2" }] },
      ],
      correctAnswer: ["o2"],
      points: 5,
      validation: { status: "valid", warnings: [] },
    },
    {
      id: "q2",
      type: "multiple_choice",
      question: [{ type: "text", content: "2 + 2 = ?" }],
      options: [
        { id: "o3", label: "A", content: [{ type: "text", content: "4" }] },
        { id: "o4", label: "B", content: [{ type: "text", content: "5" }] },
      ],
      correctAnswer: ["o3"],
      points: 5,
      validation: { status: "valid", warnings: [] },
    },
  ],
};

const mockAttempts: Attempt[] = [
  {
    id: "atm_1",
    quizId: "quiz_1",
    studentName: "Nguyễn Văn A",
    studentClass: "12A1",
    answers: { q1: "o2", q2: "o3" },
    score: 10,
    totalPoints: 10,
    timeSpent: 120,
    createdAt: "2026-12-01T09:00:00.000Z",
    examCode: "101",
  },
  {
    id: "atm_2",
    quizId: "quiz_1",
    studentName: "Trần Thị B",
    studentClass: "12A2",
    answers: { q1: "o2", q2: "o4" },
    score: 5,
    totalPoints: 10,
    timeSpent: 180,
    createdAt: "2026-12-01T09:05:00.000Z",
    examCode: "102",
  },
];

describe("examExcelExportService", () => {
  it("counts correct and wrong answers accurately", () => {
    expect(countAttemptCorrectWrong(mockQuiz, mockAttempts[0])).toEqual({
      correctCount: 2,
      wrongCount: 0,
      totalQuestions: 2,
    });
    expect(countAttemptCorrectWrong(mockQuiz, mockAttempts[1])).toEqual({
      correctCount: 1,
      wrongCount: 1,
      totalQuestions: 2,
    });
  });

  it("builds rows with STT, name, class, score, correct and wrong counts", () => {
    const rows = buildExamResultsRows(mockQuiz, mockAttempts);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      stt: 1,
      studentName: "Nguyễn Văn A",
      studentClass: "12A1",
      score: 10,
      totalPoints: 10,
      correctCount: 2,
      wrongCount: 0,
    });
    expect(rows[1]).toMatchObject({
      stt: 2,
      studentName: "Trần Thị B",
      studentClass: "12A2",
      score: 5,
      totalPoints: 10,
      correctCount: 1,
      wrongCount: 1,
    });
  });

  it("creates a valid .xlsx workbook with Kết quả thi and Thống kê theo lớp sheets", () => {
    const wb = buildExamResultsWorkbook(mockQuiz, mockAttempts);
    expect(wb.SheetNames).toEqual(["Kết quả thi", "Thống kê theo lớp"]);

    const mainRows = XLSX.utils.sheet_to_json<(string | number)[]>(wb.Sheets["Kết quả thi"], {
      header: 1,
    });
    expect(mainRows[1]).toContain("Số lượng bài làm: 2");
    expect(mainRows[3]).toEqual([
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
    ]);
    expect(mainRows[4]?.slice(0, 7)).toEqual([1, "Nguyễn Văn A", "12A1", 10, 10, 2, 0]);
    expect(mainRows[5]?.slice(0, 7)).toEqual([2, "Trần Thị B", "12A2", 5, 10, 1, 1]);

    const classRows = XLSX.utils.sheet_to_json<(string | number)[]>(
      wb.Sheets["Thống kê theo lớp"],
      { header: 1 },
    );
    expect(classRows[1]).toEqual([1, "12A1", 1, 10, 2, 0]);
    expect(classRows[2]).toEqual([2, "12A2", 1, 5, 1, 1]);
  });
});
