import { nodes, questOrder } from '@/lib/atlas';
const terms = [
  ['Request trace', 'The recorded question, evidence, and output of a model call.'],
  ['Context window', 'The token budget available to a model for its input and output.'],
  [
    'Retrieval-augmented generation (RAG)',
    'A system retrieves source material and includes it in the model’s context when generating an answer.',
  ],
  [
    'Filtering and ranking',
    'Filtering narrows the eligible sources. Ranking determines which of those reach the model first.',
  ],
  [
    'Evaluation coverage',
    'The range of situations a test set exercises, including unusual inputs and cases where the model should abstain.',
  ],
  [
    'Held-out evaluation',
    'Testing decisions on examples that were kept separate while developing the rule.',
  ],
  [
    'Provenance',
    'The origin and history of a source. Verifying its signer helps establish who supplied it.',
  ],
  ['Least privilege', 'Granting an agent only the permissions required for its assigned task.'],
];
export function MasteryRecord({ completed = questOrder }: { completed?: number[] }) {
  return (
    <section className="mastery-record">
      <h3>Skills recorded in the seal</h3>
      <div className="seal-terms">
        {questOrder.map((id) => (
          <details key={id}>
            <summary>
              <span aria-label={completed.includes(id) ? 'Earned' : 'Upcoming'}>
                {completed.includes(id) ? '✦' : '◇'}
              </span>{' '}
              {terms[id][0]}
            </summary>
            <div className="seal-definition">
              {terms[id][1]}
              <small>
                {nodes[id].title} · {nodes[id].objective}
              </small>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
