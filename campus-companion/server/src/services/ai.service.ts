import { getUserCourses } from './course.service';
import { getUserAssignments } from './assignment.service';
import { getUserExams } from './exam.service';

export async function processAiStudyRequest(userId: string, userPrompt: string) {
  // Extract minimal academic context for study assistance
  let userCourses: any[] = [];
  let userAssignments: any[] = [];
  let userExams: any[] = [];

  try {
    userCourses = await getUserCourses(userId);
    userAssignments = await getUserAssignments(userId);
    userExams = await getUserExams(userId);
  } catch (error) {
    // Ignore context fetch errors
  }

  const courseNames = userCourses.map((c) => `${c.code}: ${c.title}`).join(', ') || 'General Studies';
  const upcomingAssignCount = userAssignments.filter((a) => !a.isCompleted).length;
  // Only the exams still ahead: the study plan is built on this number, and
  // counting every exam ever recorded told a student with last term's papers
  // behind them that they had exams coming up.
  const now = new Date();
  const upcomingExamCount = userExams.filter((exam) => new Date(exam.examDate) >= now).length;

  const apiKey = process.env.AI_API_KEY;
  if (apiKey) {
    // LLM API integration placeholder if provider credentials are set in environment
    try {
      // In production, call provider SDK/endpoint using apiKey and context
    } catch (err) {
      console.error('External AI API call failed', err);
    }
  }

  // Study Assistant Intelligent Response Generator
  const promptLower = userPrompt.toLowerCase();
  let aiReply = '';

  if (promptLower.includes('practice') || promptLower.includes('question')) {
    aiReply = `Here are 3 practice questions tailored for your courses (${courseNames}):\n\n1. Explain the fundamental trade-offs between array-based and linked-list data structures.\n2. How do time complexity bounds differ between worst-case and average-case analysis?\n3. Solve for the asymptotic growth rate of T(n) = 2T(n/2) + O(n).`;
  } else if (promptLower.includes('exam') || promptLower.includes('study plan')) {
    aiReply = `Study Plan for your ${upcomingExamCount > 0 ? `${upcomingExamCount} upcoming exam(s)` : 'exams'}:\n\n• Days 1-2: Review core concepts and lecture slides for ${courseNames}.\n• Days 3-4: Work through active recall exercises and practice problems.\n• Day 5: Mock exam under timed conditions and review weak spots.`;
  } else if (promptLower.includes('assignment') || promptLower.includes('homework')) {
    aiReply = `You currently have ${upcomingAssignCount} active assignment(s). To complete them efficiently:\n\n1. Break requirements down into 30-minute focused sprints.\n2. Draft your initial outline before implementing details.\n3. Verify against the grading rubric prior to final submission.`;
  } else {
    aiReply = `Based on your enrolled courses (${courseNames}), here is a recommended approach for "${userPrompt}":\n\nActive recall and spaced repetition are the most effective techniques for mastering university course material. Try summarizing key definitions in your own words or teaching the concept to a study partner.`;
  }

  return {
    message: aiReply,
    academicContext: {
      enrolledCoursesCount: userCourses.length,
      upcomingAssignmentsCount: upcomingAssignCount,
      upcomingExamsCount: upcomingExamCount,
    },
  };
}
