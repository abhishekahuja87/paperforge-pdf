import React from 'react';
import { BulkCertificateMaker } from './BulkCertificateMaker';

/**
 * The single-certificate pages (achievement, participation and the rest) open the one certificate maker on their own
 * starter. Their addresses, headings, guides and questions stay their own.
 */
export const AchievementCertificatePage: React.FC = () => <BulkCertificateMaker initialStarter="achievement" />;
export const ParticipationCertificatePage: React.FC = () => <BulkCertificateMaker initialStarter="participation" />;
export const AppreciationCertificatePage: React.FC = () => <BulkCertificateMaker initialStarter="appreciation" />;
export const CompletionCertificatePage: React.FC = () => <BulkCertificateMaker initialStarter="completion" />;
export const SportsWinnerCertificatePage: React.FC = () => <BulkCertificateMaker initialStarter="sports" />;
export const PerfectAttendanceCertificatePage: React.FC = () => <BulkCertificateMaker initialStarter="attendance" />;
export const EmployeeOfTheMonthCertificatePage: React.FC = () => <BulkCertificateMaker initialStarter="employee" />;
export const BestStudentCertificatePage: React.FC = () => <BulkCertificateMaker initialStarter="student" />;
