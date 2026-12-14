import './globals.css';

export const metadata = {
  title: 'FlagForge — Claude designs the CTF. We run the battle.',
  description: 'Host live capture-the-flag security events. Your Claude designs the challenges; FlagForge hosts them, checks flags and runs the scoreboard.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
