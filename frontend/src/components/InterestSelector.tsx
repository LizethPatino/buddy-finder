
/**
 * Reusable interest selection component.
 * Displays interest labels and reports selected identifiers.
 */

import type { Interest } from '../types/interest';

import './InterestSelector.css';

interface InterestSelectorProps {
  interests: Interest[];
  selectedInterestIds: string[];
  onToggle: (interestId: string) => void;
  disabled?: boolean;
}

/**
 * Renders selectable interest chips.
 */
function InterestSelector({
  interests,
  selectedInterestIds,
  onToggle,
  disabled = false,
}: InterestSelectorProps) {
  return (
    <div className="interest-selector">

      <div
        className="interest-grid"
        role="group"
        aria-label="Select your interests"
      >

        {interests.map((interest) => {
          const isSelected =
            selectedInterestIds.includes(interest.id);

          return (
            <button
              key={interest.id}
              type="button"
              className={
                isSelected
                  ? 'interest-chip interest-chip-selected'
                  : 'interest-chip'
              }
              aria-pressed={isSelected}
              disabled={disabled}
              onClick={() => onToggle(interest.id)}
            >
              <span>{interest.label}</span>

              {isSelected && (
                <span
                  className="interest-check"
                  aria-hidden="true"
                >
                  ✓
                </span>
              )}

            </button>
          );
        })}

      </div>

      <p className="interest-count" aria-live="polite">
        {selectedInterestIds.length}
        {' '}
        {selectedInterestIds.length === 1
          ? 'interest selected'
          : 'interests selected'}
      </p>

    </div>
  );
}

export default InterestSelector;
