import React from 'react';

/** The round speech-bubble of the "Message {name}" buttons (the design's own drawing). */
export const MessageIcon = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="20"
    height="20"
    viewBox="0 0 400 400"
    fill="currentColor"
    style={{ flex: 'none' }}
  >
    <path d="M295.25,277.54c-29.78,29.59-75.37,38.05-115.89,30.99-10.34-1.8-16.59-6.51-27.52-2.21-7.86,3.09-15.13,8.4-23.6,10.69-15.75,4.25-24.19,1.57-39.23-.32-5.52-.69-13.43,1.65-10.75-7.8,4.13-3.73,8.69-7.16,12.58-11.12,5.01-5.09,9.44-11.27,14.09-16.67,1.53-1.77,4.57-3.49,5.48-6.17.22-1.55-5.84-6.39-7.25-8.19-12.33-15.73-15.55-37-16.4-56.71-2.12-49.09,21.37-96.15,66.9-116.67,60.85-27.43,136.87-10.8,161.16,56,13.47,37.03,9.63,99.16-19.58,128.18ZM91.83,309.58c7.19,1.3,13.53,2.39,20.86,1.45,16.96-2.16,25.24-8.44,39.8-14.65,7.01-2.99,12.98.94,20.34,2.03,22.59,3.33,46.09,4.32,67.99-2.93,33.68-11.15,58.74-28.94,67.68-64.92,17.39-69.95-17.46-138.81-94.9-139.82-62.05-.81-110.89,39.16-117.24,101.62-1.9,18.71,2.62,54.17,14.4,69.29,2,2.56,7.89,7.09,7.82,10.34-.05,2.15-.65,7.51-1.95,9.31-6.7,9.23-17.07,16-23.5,25.31-.63.92-1.5,1.74-1.31,2.97Z" />
  </svg>
);

export const StarIcon = ({ size = 14, filled = true, className }) => (
  <svg
    aria-hidden="true"
    focusable="false"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    style={{ flex: 'none', opacity: filled ? 1 : 0.25 }}
  >
    <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.5 1.3 6.6L12 17.2l-5.9 3.3 1.3-6.6-4.9-4.5 6.6-.8z" />
  </svg>
);

export const ChevronDown = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M6 9l6 6 6-6" />
  </svg>
);

export const LinkedInIcon = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="5" y="5" width="14" height="14" rx="2.5" />
    <path d="M9 11v5M9 8.3v.2M12.2 16v-3c0-2.4 3.3-2.4 3.3 0v3M12.2 11v5" />
  </svg>
);

export const InstagramIcon = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="5" y="5" width="14" height="14" rx="4" />
    <circle cx="12" cy="12" r="3.2" />
    <circle cx="16.3" cy="7.7" r="0.6" fill="currentColor" />
  </svg>
);

export const LinkIcon = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
    <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
  </svg>
);
