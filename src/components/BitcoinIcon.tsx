const BitcoinIcon = ({ className = "w-12 h-12" }: { className?: string }) => {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="32" cy="32" r="30" className="fill-primary" />
      <path
        d="M44.5 28.5c.5-3.5-2.1-5.3-5.8-6.6l1.2-4.8-2.9-.7-1.2 4.7c-.8-.2-1.6-.4-2.4-.6l1.2-4.7-2.9-.7-1.2 4.8c-.6-.1-1.3-.3-1.9-.4l-4-.5-.8 3.1s2.1.5 2.1.5c1.2.3 1.4 1.1 1.3 1.7l-1.3 5.4c.1 0 .2 0 .3.1h-.3l-1.9 7.5c-.1.4-.5.9-1.2.7l-2.1-.5-1.4 3.3 3.8.9c.7.2 1.4.4 2.1.5l-1.2 4.9 2.9.7 1.2-4.8c.8.2 1.6.4 2.4.6l-1.2 4.8 2.9.7 1.2-4.9c5 .9 8.8.5 10.4-4 1.3-3.6-.1-5.7-2.6-7 1.9-.4 3.3-1.7 3.6-4.2zm-6.5 9.1c-.9 3.6-7.1 1.7-9.1 1.2l1.6-6.5c2 .5 8.5 1.5 7.5 5.3zm.9-9.2c-.8 3.3-5.9 1.6-7.6 1.2l1.5-5.9c1.7.4 7 1.2 6.1 4.7z"
        className="fill-primary-foreground"
      />
    </svg>
  );
};

export default BitcoinIcon;
