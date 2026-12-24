// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import type { Step } from '../../../data/portfolioStudy'

/**
 * Steps down a line, with what happens when one fails branching off to the
 * right, or under the step on a phone. A real list, so it reads in order.
 */
export default function FlowDiagram({ steps }: { steps: readonly Step[] }) {
    return (
        <ol className="st-flow">
            {steps.map(({ id, name, text, fail }) => (
                <li key={id} className="st-flow__row">
                    <div className="st-flow__step">
                        <strong>{name}</strong>
                        <p>{text}</p>
                    </div>
                    {fail ? (
                        <p className="st-flow__fail">
                            <strong>{fail.when}<span className="sr-only">: </span></strong>
                            {fail.then}
                        </p>
                    ) : null}
                </li>
            ))}
        </ol>
    )
}
