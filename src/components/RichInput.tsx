import React, { useRef, useEffect } from 'react';

interface RichInputProps {
    value: string;
    onChange: (html: string) => void;
    placeholder?: string;
    className?: string;
}

export const RichInput: React.FC<RichInputProps> = ({ value, onChange, placeholder, className }) => {
    const contentRef = useRef<HTMLDivElement>(null);

    // Sync external value changes (resetting)
    useEffect(() => {
        if (contentRef.current && contentRef.current.innerHTML !== value) {
            // Only update if significantly different to avoid cursor jumping
            // For simple inputs like cleared state, this is fine.
            if (value === "") {
                contentRef.current.innerHTML = "";
            }
        }
    }, [value]);

    const handleInput = () => {
        if (contentRef.current) {
            onChange(contentRef.current.innerHTML);
        }
    };

    return (
        <div className={`relative h-full ${className}`}>
            <div
                ref={contentRef}
                contentEditable
                onInput={handleInput}
                className="
          h-full w-full 
          overflow-y-auto 
          focus:outline-none 
          empty:before:content-[attr(data-placeholder)] empty:before:text-slate-400
          prose prose-sm max-w-none
        "
                data-placeholder={placeholder}
            />
        </div>
    );
};
