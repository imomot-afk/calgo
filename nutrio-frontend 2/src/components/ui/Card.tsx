import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  hoverable?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  onClick,
  hoverable = false,
}) => {
  const hoverClass = hoverable ? 'hover:shadow-lg hover:-translate-y-0.5 cursor-pointer active:scale-[0.98]' : '';
  
  return (
    <div
      className={`
        bg-white dark:bg-gray-800 
        rounded-2xl shadow-sm 
        transition-all duration-200
        ${hoverClass}
        ${className}
      `}
      onClick={onClick}
    >
      {children}
    </div>
  );
};
