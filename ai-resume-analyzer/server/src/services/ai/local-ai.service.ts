import { AIService } from './ai.types';
import {
  ImprovementItem,
  LearningAreaItem,
  MatchingAreaItem,
  MissingSkillItem,
  RequirementItem,
  ResumeAnalysis,
  SkillItem,
} from '../../types/analysis.types';

/**
 * A deterministic, offline analysis used when no model key is configured.
 *
 * It does not invent anything: every claim it makes is a skill name it found in
 * the job description and then looked for in the resume. That keeps the project
 * runnable with one command and no external service, and it gives the model
 * path a fixed baseline to be compared against.
 */

interface SkillDefinition {
  name: string;
  aliases: string[];
  category: string;
}

const SKILLS: SkillDefinition[] = [
  { name: 'JavaScript', aliases: ['javascript'], category: 'Language' },
  { name: 'TypeScript', aliases: ['typescript'], category: 'Language' },
  { name: 'Node.js', aliases: ['node.js', 'nodejs', 'node'], category: 'Runtime' },
  { name: 'Express', aliases: ['express', 'expressjs', 'express.js'], category: 'Framework' },
  { name: 'React', aliases: ['react', 'reactjs', 'react.js'], category: 'Framework' },
  { name: 'Next.js', aliases: ['next.js', 'nextjs'], category: 'Framework' },
  { name: 'Python', aliases: ['python'], category: 'Language' },
  { name: 'Django', aliases: ['django'], category: 'Framework' },
  { name: 'Flask', aliases: ['flask'], category: 'Framework' },
  { name: 'FastAPI', aliases: ['fastapi'], category: 'Framework' },
  { name: 'Java', aliases: ['java'], category: 'Language' },
  { name: 'Spring', aliases: ['spring', 'spring boot', 'springboot'], category: 'Framework' },
  { name: 'C#', aliases: ['c#', 'csharp'], category: 'Language' },
  { name: '.NET', aliases: ['.net', 'dotnet', 'asp.net'], category: 'Framework' },
  { name: 'Go', aliases: ['golang'], category: 'Language' },
  { name: 'Rust', aliases: ['rust'], category: 'Language' },
  { name: 'PHP', aliases: ['php'], category: 'Language' },
  { name: 'Laravel', aliases: ['laravel'], category: 'Framework' },
  { name: 'Ruby', aliases: ['ruby'], category: 'Language' },
  { name: 'Rails', aliases: ['rails', 'ruby on rails'], category: 'Framework' },
  { name: 'SQL', aliases: ['sql'], category: 'Database' },
  { name: 'PostgreSQL', aliases: ['postgresql', 'postgres', 'psql'], category: 'Database' },
  { name: 'MySQL', aliases: ['mysql'], category: 'Database' },
  { name: 'SQLite', aliases: ['sqlite'], category: 'Database' },
  { name: 'MongoDB', aliases: ['mongodb', 'mongo'], category: 'Database' },
  { name: 'Redis', aliases: ['redis'], category: 'Database' },
  { name: 'Prisma', aliases: ['prisma'], category: 'ORM' },
  { name: 'Docker', aliases: ['docker'], category: 'Infrastructure' },
  { name: 'Kubernetes', aliases: ['kubernetes', 'k8s'], category: 'Infrastructure' },
  { name: 'AWS', aliases: ['aws', 'amazon web services'], category: 'Cloud' },
  { name: 'Azure', aliases: ['azure'], category: 'Cloud' },
  { name: 'Google Cloud', aliases: ['gcp', 'google cloud'], category: 'Cloud' },
  { name: 'CI/CD', aliases: ['ci/cd', 'cicd', 'continuous integration'], category: 'Practice' },
  { name: 'Git', aliases: ['git'], category: 'Tool' },
  { name: 'GitHub Actions', aliases: ['github actions'], category: 'Tool' },
  { name: 'REST', aliases: ['rest', 'restful', 'rest api'], category: 'API' },
  { name: 'GraphQL', aliases: ['graphql'], category: 'API' },
  { name: 'gRPC', aliases: ['grpc'], category: 'API' },
  { name: 'WebSockets', aliases: ['websocket', 'websockets', 'socket.io'], category: 'API' },
  { name: 'Jest', aliases: ['jest'], category: 'Testing' },
  { name: 'Vitest', aliases: ['vitest'], category: 'Testing' },
  { name: 'Pytest', aliases: ['pytest'], category: 'Testing' },
  { name: 'Linux', aliases: ['linux'], category: 'Tool' },
  { name: 'Nginx', aliases: ['nginx'], category: 'Infrastructure' },
  { name: 'Kafka', aliases: ['kafka'], category: 'Infrastructure' },
  { name: 'RabbitMQ', aliases: ['rabbitmq'], category: 'Infrastructure' },
  { name: 'Microservices', aliases: ['microservices', 'microservice'], category: 'Architecture' },
  { name: 'Terraform', aliases: ['terraform'], category: 'Infrastructure' },
  { name: 'Jenkins', aliases: ['jenkins'], category: 'Tool' },
  { name: 'Agile', aliases: ['agile', 'scrum'], category: 'Practice' },
  { name: 'Tailwind', aliases: ['tailwind'], category: 'Framework' },
  { name: 'HTML', aliases: ['html'], category: 'Language' },
  { name: 'CSS', aliases: ['css'], category: 'Language' },
  { name: 'JWT', aliases: ['jwt'], category: 'Security' },
  { name: 'OAuth', aliases: ['oauth'], category: 'Security' },
  { name: 'Elasticsearch', aliases: ['elasticsearch'], category: 'Database' },
];

const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Whole-word match that still works for names such as node.js, c# and .net. */
const hasTerm = (text: string, term: string): boolean =>
  new RegExp(`(^|[^a-z0-9+#.])${escapeRegex(term)}([^a-z0-9+#]|$)`).test(text);

const normalize = (text: string): string => text.toLowerCase().replace(/\s+/g, ' ');

const countTerm = (text: string, term: string): number => {
  const pattern = new RegExp(`(^|[^a-z0-9+#.])${escapeRegex(term)}([^a-z0-9+#]|$)`, 'g');
  return (text.match(pattern) ?? []).length;
};

const sentences = (text: string): string[] =>
  text
    .split(/[.!?]\s+|\n+/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line.length > 0);

const findSkill = (text: string, skill: SkillDefinition): string | null => {
  const alias = skill.aliases.find((candidate) => hasTerm(text, candidate));
  return alias ?? null;
};

const evidenceFor = (text: string, skill: SkillDefinition): string | undefined => {
  const alias = findSkill(text.toLowerCase(), skill);
  if (!alias) return undefined;
  const line = sentences(text).find((candidate) => hasTerm(candidate.toLowerCase(), alias));
  return line ? line.slice(0, 200) : undefined;
};

const importanceOf = (count: number): 'high' | 'medium' | 'low' =>
  count >= 3 ? 'high' : count === 2 ? 'medium' : 'low';

export class LocalAIService implements AIService {
  public readonly engine = 'local';

  public async analyzeResume(resumeText: string, jobDescription: string): Promise<ResumeAnalysis> {
    const resume = normalize(resumeText);
    const description = normalize(jobDescription);

    const skillsInDescription = SKILLS.filter((skill) => findSkill(description, skill));
    const skillsInResume = SKILLS.filter((skill) => findSkill(resume, skill));
    const resumeSkillNames = new Set(skillsInResume.map((skill) => skill.name));

    const matched = skillsInDescription.filter((skill) => resumeSkillNames.has(skill.name));
    const missing = skillsInDescription.filter((skill) => !resumeSkillNames.has(skill.name));

    const score = this.score(resume, description, matched.length, skillsInDescription.length);
    const hasNumbers = /\d/.test(resumeText);

    const skills: SkillItem[] = skillsInResume.map((skill) => ({
      name: skill.name,
      category: skill.category,
      evidence: evidenceFor(resumeText, skill),
    }));

    const relevantExperience = matched
      .map((skill) => ({
        title: evidenceFor(resumeText, skill)?.slice(0, 80) ?? `Work with ${skill.name}`,
        relevance: `Mentions ${skill.name}, which the job description asks for.`,
        evidence: evidenceFor(resumeText, skill),
      }))
      .slice(0, 3);

    const jobRequirements: RequirementItem[] = skillsInDescription.map((skill) => ({
      requirement: skill.name,
      importance: importanceOf(countTerm(description, findSkill(description, skill)!)),
    }));

    const matchingAreas: MatchingAreaItem[] = matched.map((skill) => ({
      area: skill.name,
      explanation: `Named in the job description and present in the resume${evidenceFor(resumeText, skill) ? ` ("${evidenceFor(resumeText, skill)}")` : ''}.`,
    }));

    const missingSkills: MissingSkillItem[] = missing.map((skill) => ({
      skill: skill.name,
      importance: importanceOf(countTerm(description, findSkill(description, skill)!)),
      explanation: `${skill.name} is named in the job description but does not appear in the resume.`,
    }));

    const resumeImprovements: ImprovementItem[] = [];
    missing
      .filter((skill) => importanceOf(countTerm(description, findSkill(description, skill)!)) === 'high')
      .slice(0, 3)
      .forEach((skill) => {
        resumeImprovements.push({
          section: 'Skills',
          suggestion: `The job description leans on ${skill.name}. Add it with evidence if you have used it.`,
        });
      });
    if (!hasNumbers) {
      resumeImprovements.push({
        section: 'Experience',
        suggestion: 'No measurable outcome appears in the resume. Add figures such as request counts, latency or users served.',
      });
    }
    if (skillsInResume.length === 0) {
      resumeImprovements.push({
        section: 'Skills',
        suggestion: 'Name the tools and languages you use directly; a keyword search cannot credit what the resume never says.',
      });
    }

    const learningAreas: LearningAreaItem[] = missing
      .slice(0, 5)
      .map((skill) => ({
        topic: skill.name,
        reason: 'Asked for by this job description and not shown in the resume yet.',
      }));

    return {
      summary: `${matched.length} of ${skillsInDescription.length} skills named in the job description appear in this resume, a ${score}% keyword match. This is the offline analysis: it compares skill names only and makes no judgement about seniority or quality.`,
      skills,
      relevantExperience,
      jobRequirements,
      matchingAreas,
      missingSkills,
      resumeImprovements,
      interviewTopics: matched.slice(0, 6).map((skill) => skill.name),
      learningAreas,
      heuristicMatchScore: score,
    };
  }

  private score(
    resume: string,
    description: string,
    matchedCount: number,
    descriptionSkillCount: number
  ): number {
    if (descriptionSkillCount > 0) {
      return Math.round((matchedCount / descriptionSkillCount) * 100);
    }

    // No recognised skill in the job description: fall back to the share of its
    // longer words that also appear in the resume.
    const words = Array.from(
      new Set(
        description
          .split(/[^a-z0-9+#.]+/)
          .filter((word) => word.length >= 4 && !/^\d+$/.test(word))
      )
    );
    if (words.length === 0) return 0;
    const found = words.filter((word) => hasTerm(resume, word)).length;
    return Math.round((found / words.length) * 100);
  }
}
