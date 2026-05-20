import React from 'react';

const EvaluationTabs = ({ sections, activeSection, onChange }) => {
  return (
    <div className="mb-4">
      <div className="bg-white rounded-2xl border border-purple-100 p-1.5 shadow-sm">
        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${sections.length}, 1fr)` }}>
          {sections.map((section) => {
            const isActive = activeSection === section;
            
            return (
              <button
                key={section}
                onClick={() => onChange(section)}
                className={`
                  py-2.5 px-2 rounded-xl text-xs font-semibold transition-all
                  ${isActive 
                    ? 'bg-purple-600 text-white shadow-sm' 
                    : 'text-slate-600 hover:bg-purple-50 hover:text-purple-700'
                  }
                `}
              >
                {section}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default EvaluationTabs;