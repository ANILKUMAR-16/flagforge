// Demo challenges. Data is generated from the flags in code so every challenge is guaranteed solvable.

function caesar(s, k) {
  return s.replace(/[a-z]/gi, (ch) => {
    const base = ch <= 'Z' ? 65 : 97;
    return String.fromCharCode(((ch.charCodeAt(0) - base + k + 26) % 26) + base);
  });
}

export function seedChallenges() {
  const f1 = 'flag{veni_vidi_decrypti}';
  const f2 = 'flag{b64_all_the_way_down}';
  const f3 = 'flag{203.0.113.77}';
  const f4 = 'flag{hex_is_just_base16}';
  const f5 = 'flag{x0r_is_its_own_inverse}';

  const b64twice = Buffer.from(Buffer.from(f2).toString('base64')).toString('base64');
  const hex = Buffer.from(f4).toString('hex').match(/.{2}/g).join(' ');
  const xorBytes = Array.from(Buffer.from(f5)).map((b) => '0x' + (b ^ 0x2a).toString(16).padStart(2, '0'));

  const log = [
    'Dec 14 02:11:03 web01 sshd[4121]: Failed password for root from 198.51.100.23 port 51122 ssh2',
    'Dec 14 02:11:05 web01 sshd[4121]: Failed password for root from 198.51.100.23 port 51122 ssh2',
    'Dec 14 02:13:40 web01 sshd[4188]: Accepted publickey for deploy from 10.0.4.12 port 40022 ssh2',
    'Dec 14 02:15:12 web01 sshd[4201]: Failed password for admin from 203.0.113.77 port 60311 ssh2',
    'Dec 14 02:15:14 web01 sshd[4201]: Failed password for admin from 203.0.113.77 port 60311 ssh2',
    'Dec 14 02:15:17 web01 sshd[4201]: Failed password for admin from 203.0.113.77 port 60311 ssh2',
    'Dec 14 02:15:19 web01 sshd[4201]: Failed password for admin from 203.0.113.77 port 60311 ssh2',
    'Dec 14 02:15:22 web01 sshd[4201]: Accepted password for admin from 203.0.113.77 port 60311 ssh2',
    'Dec 14 02:16:01 web01 sshd[4230]: Failed password for invalid user test from 192.0.2.140 port 33012 ssh2',
    'Dec 14 02:16:09 web01 sshd[4230]: Failed password for invalid user oracle from 192.0.2.140 port 33012 ssh2',
  ].join('\n');

  return [
    {
      title: "Caesar's Salad",
      category: 'crypto',
      difficulty: 'easy',
      points: 100,
      description: 'An ancient general left this note. He always shifted his letters by the same amount.',
      data: caesar(f1, 3),
      hint: 'Shift every letter back by 3. Braces and underscores stay put.',
      hint_cost: 25,
      flag: f1,
    },
    {
      title: 'Base Jump',
      category: 'crypto',
      difficulty: 'easy',
      points: 100,
      description: 'Someone encoded the flag, then got nervous and encoded it again.',
      data: b64twice,
      hint: 'Base64-decode it. Then do it one more time.',
      hint_cost: 25,
      flag: f2,
    },
    {
      title: 'Log Detective',
      category: 'forensics',
      difficulty: 'medium',
      points: 200,
      description:
        'Our server was brute-forced last night. Find the IP address that broke in (failed attempts followed by a successful password login).\n\nSubmit it as flag{IP_ADDRESS}.',
      data: log,
      hint: 'Look for "Accepted password" right after a run of "Failed password" lines from the same IP.',
      hint_cost: 50,
      flag: f3,
    },
    {
      title: 'Hex Marks the Spot',
      category: 'misc',
      difficulty: 'easy',
      points: 150,
      description: 'A treasure map written entirely in pairs of characters.',
      data: hex,
      hint: 'Each pair is one ASCII byte in hexadecimal.',
      hint_cost: 30,
      flag: f4,
    },
    {
      title: 'XOR Vault',
      category: 'reverse',
      difficulty: 'medium',
      points: 250,
      description: 'The vault checks your password with the function below. Reverse it to find the flag.',
      data: `function check(input) {\n  const secret = [${xorBytes.join(', ')}];\n  if (input.length !== secret.length) return false;\n  for (let i = 0; i < input.length; i++) {\n    if ((input.charCodeAt(i) ^ 0x2a) !== secret[i]) return false;\n  }\n  return true;\n}`,
      hint: 'XOR is its own inverse: secret[i] ^ 0x2a gives you each character back.',
      hint_cost: 60,
      flag: f5,
    },
  ];
}
