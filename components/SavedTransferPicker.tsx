import React, { useState, useEffect } from 'react';
import { SavedTransferTemplate } from '../types';
import { db } from '../services/database';
import {
  BookmarkIcon,
  StarIcon,
  ChevronRightIcon,
  SparklesIcon,
  PlusIcon,
} from './Icons';

interface SavedTransferPickerProps {
  onSelectTemplate: (template: SavedTransferTemplate) => void;
  onOpenManageModal?: () => void;
  userEmail?: string;
  className?: string;
}

export const SavedTransferPicker: React.FC<SavedTransferPickerProps> = ({
  onSelectTemplate,
  onOpenManageModal,
  userEmail,
  className = '',
}) => {
  const [templates, setTemplates] = useState<SavedTransferTemplate[]>([]);

  useEffect(() => {
    const fetchTemplates = async () => {
      try {
        const list = await db.getSavedTemplates(userEmail);
        setTemplates(list);
      } catch (err) {
        console.warn('Failed to fetch templates in picker', err);
      }
    };
    fetchTemplates();

    const handleUpdate = (e: any) => {
      if (e.detail && Array.isArray(e.detail)) {
        setTemplates(e.detail);
      }
    };
    window.addEventListener('db_saved_templates_updated', handleUpdate);
    return () => window.removeEventListener('db_saved_templates_updated', handleUpdate);
  }, [userEmail]);

  if (templates.length === 0) return null;

  return (
    <div className={`p-4 bg-slate-100/80 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-2xl ${className}`}>
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <BookmarkIcon className="w-4 h-4 text-primary" />
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Quick-Fill Saved Templates
          </span>
        </div>
        {onOpenManageModal && (
          <button
            type="button"
            onClick={onOpenManageModal}
            className="text-[11px] font-bold text-primary hover:underline flex items-center gap-1"
          >
            <span>Manage All ({templates.length})</span>
            <ChevronRightIcon className="w-3 h-3" />
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {templates.slice(0, 6).map(tmpl => (
          <button
            key={tmpl.id}
            type="button"
            onClick={() => onSelectTemplate(tmpl)}
            className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 hover:border-primary dark:hover:border-primary rounded-xl text-left transition-all hover:scale-[1.02] active:scale-95 shrink-0 shadow-sm group"
          >
            {tmpl.isFavorite ? (
              <StarIcon className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
            ) : (
              <div className="w-2 h-2 rounded-full bg-primary shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[140px] group-hover:text-primary transition-colors">
                {tmpl.name}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono truncate max-w-[140px]">
                {tmpl.recipientName} {tmpl.amount ? `• $${tmpl.amount}` : ''}
              </p>
            </div>
          </button>
        ))}

        {onOpenManageModal && (
          <button
            type="button"
            onClick={onOpenManageModal}
            className="flex items-center gap-1.5 px-3 py-2 border border-dashed border-slate-300 dark:border-white/20 hover:border-primary text-slate-600 dark:text-slate-300 hover:text-primary rounded-xl text-xs font-bold shrink-0 transition-colors"
          >
            <PlusIcon className="w-3.5 h-3.5" />
            <span>More</span>
          </button>
        )}
      </div>
    </div>
  );
};
