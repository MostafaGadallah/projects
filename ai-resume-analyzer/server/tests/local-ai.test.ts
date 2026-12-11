import { describe, it, expect } from 'vitest';
import { LocalAIService } from '../src/services/ai/local-ai.service';

const service = new LocalAIService();

const resume = `
Mostafa Gadallah
Backend engineer with five years building Node.js and TypeScript services.
Built REST APIs on PostgreSQL and Prisma, ran 40 containers with Docker.
`;

describe('local analysis', () => {
  it('finds the skills the resume and the job description share', async () => {
    const result = await service.analyzeResume(
      resume,
      'We need a backend engineer with TypeScript, Node.js, REST and PostgreSQL.'
    );

    const matched = result.matchingAreas.map((area) => area.area);
    expect(matched).toEqual(expect.arrayContaining(['TypeScript', 'Node.js', 'PostgreSQL']));
    expect(result.heuristicMatchScore).toBe(100);
    expect(result.missingSkills).toHaveLength(0);
  });

  it('names the skill the job description asks for and the resume never mentions', async () => {
    const result = await service.analyzeResume(resume, 'Kubernetes and Rust are required.');

    const missing = result.missingSkills.map((skill) => skill.skill);
    expect(missing).toEqual(expect.arrayContaining(['Kubernetes', 'Rust']));
    expect(result.heuristicMatchScore).toBe(0);
    expect(result.learningAreas.map((area) => area.topic)).toEqual(expect.arrayContaining(['Kubernetes']));
  });

  it('scores a partial match between the two', async () => {
    const result = await service.analyzeResume(resume, 'TypeScript, Node.js, Kubernetes and Terraform.');

    expect(result.heuristicMatchScore).toBe(50);
    expect(result.missingSkills.map((skill) => skill.skill)).toEqual(
      expect.arrayContaining(['Kubernetes', 'Terraform'])
    );
  });

  it('matches regardless of case and does not credit a word that only looks similar', async () => {
    const result = await service.analyzeResume(
      'I write TYPESCRIPT daily and enjoy node.js tooling.',
      'typescript and node.js'
    );

    expect(result.heuristicMatchScore).toBe(100);

    const other = await service.analyzeResume('I write JavaScript.', 'We use Java.');
    expect(other.missingSkills.map((skill) => skill.skill)).toContain('Java');
  });

  it('quotes the line it found the skill on', async () => {
    const result = await service.analyzeResume(resume, 'TypeScript');

    const skill = result.skills.find((item) => item.name === 'TypeScript');
    expect(skill?.evidence).toContain('TypeScript');
  });

  it('asks for measurable outcomes when the resume has no numbers', async () => {
    const result = await service.analyzeResume(
      'Backend engineer. Wrote services in Node.js.',
      'Node.js backend engineer'
    );

    expect(result.resumeImprovements.map((item) => item.section)).toContain('Experience');
  });

  it('is deterministic', async () => {
    const first = await service.analyzeResume(resume, 'TypeScript, Kubernetes');
    const second = await service.analyzeResume(resume, 'TypeScript, Kubernetes');

    expect(second).toEqual(first);
  });

  it('reports its engine so a response says where the analysis came from', () => {
    expect(service.engine).toBe('local');
  });
});
