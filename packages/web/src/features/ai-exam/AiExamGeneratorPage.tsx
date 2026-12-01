import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { AiExamGenerator } from './AiExamGenerator';

export function AiExamGeneratorPage() {
  useDocumentTitle('solsticeQuiz - AI Exam Generator');
  return <AiExamGenerator showHeader={false} />;
}
