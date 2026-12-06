export default {
  'base64-encode-decode': {
    h: 'Base64 Encode and Decode: What It Is and When to Use It',
    lede: 'Base64 turns any data into plain text characters that survive email, JSON and URLs. It is not encryption, but you will meet it everywhere, from data URIs to API tokens. Encode or decode it in your browser.',
    kw: 'base64 encode, base64 decode, base64 online, what is base64, data URI',
    wiki: 'Base64',
    use: [
      'Developers and testers — Decode a token or encode a small file.',
      'Embedding images — Create a data URI.',
      'Debugging — Read a Base64 value in a log or header.',
    ],
    read: 'The text "Hello, Easytoolkit! 👋" is 24 bytes long and encodes to 32 Base64 characters: SGVsbG8sIEVhc3l0b29sa2l0ISDwn5GL. Base64 makes data about a third larger, and the emoji works because the text is converted to UTF-8 bytes first.',
    mist: [
      'Treating it as encryption — Anyone can decode Base64.',
      'Pasting secrets into online tools you do not trust — This tool runs in your browser, but be careful in general.',
      'Mixing alphabets — URL-safe Base64 uses - and _ instead of + and /.',
    ],
    tips: [
      'Use the **URL-safe alphabet** for values in links.',
      'Encode query strings with the {{url-encode-decode}}.',
      'Make strong secrets with the {{password-generator}}.',
    ],
    faq: [
      ['What is Base64?', 'A way of representing binary data using 64 printable characters, so it can travel safely through text-based systems.'],
      ['Is Base64 secure?', 'No. It is an encoding, not encryption. Anyone can decode it.'],
    ],
  },
  'bandwidth-calculator': {
    h: 'Bandwidth Calculator: How Long Will That Download Take?',
    lede: 'A 4.7 GB file on a 100 Mbps line does not take 4 minutes, because bits and bytes are different and overhead eats a slice. This calculator shows the real transfer time, the speed you need or the data you can move.',
    kw: 'bandwidth calculator, download time calculator, Mbps to MB/s, file transfer time',
    wiki: 'Bandwidth_(computing)',
    use: [
      'Downloads and backups — Estimate how long they will take.',
      'Choosing a plan — Find the speed you need for a deadline.',
      'Streaming and servers — Work out the data a connection can carry.',
    ],
    read: '4.7 GB over a 100 Mbps connection with 5% protocol overhead takes about 6 minutes and 36 seconds. The effective speed is 95 Mbps, or 12.5 MB/s at the full 100. Providers sell speeds in megabits, but files are sized in megabytes, which is a factor of eight.',
    mist: [
      'Mixing bits and bytes — Mbps is megabits per second, MB/s is megabytes.',
      'Forgetting overhead — Real transfers are slower than the line speed.',
      'Ignoring Wi-Fi limits — Wi-Fi often delivers less than the plan speed.',
    ],
    tips: [
      'Divide Mbps by **8** to get MB/s.',
      'Calculate network ranges with the {{ip-subnet-calculator}}.',
      'Convert units with the {{unit-converter}}.',
    ],
    faq: [
      ['What is the difference between Mbps and MB/s?', 'Mbps is megabits per second and MB/s is megabytes per second. One byte is eight bits.'],
      ['Why is my download slower than my plan?', 'Overhead, Wi-Fi, server speed and congestion all reduce real speed.'],
    ],
  },
  'password-generator': {
    h: 'Password Generator: Strong Random Passwords Made in Your Browser',
    lede: 'People are terrible at inventing random passwords, and attackers know their tricks. A generator is not. Choose a length and the character types and get strong passwords that never leave your device.',
    kw: 'password generator, strong password generator, random password, how long should a password be',
    wiki: 'Password_strength',
    fb: { force: true, inputs: [['Length', '16 characters'], ['How many', '5'], ['Uppercase (A-Z)', 'Include'], ['Lowercase (a-z)', 'Include'], ['Numbers (0-9)', 'Include'], ['Symbols (!@#$)', 'Include']], main: ['Strength', 'Very strong', '103 bits of entropy'], stats: [['Entropy', '103.4 bits'], ['Character pool', '88 characters'], ['Time to crack at 10 billion guesses a second', 'trillions of years or more']] },
    use: [
      'New accounts — Make a unique password for every site.',
      'Replacing weak passwords — Retire the old reused ones.',
      'Passphrases and PINs — Pick the length and character types.',
    ],
    read: 'A 16-character password using uppercase, lowercase, numbers and symbols draws from a pool of 88 characters and has about 103 bits of entropy. At 10 billion guesses a second it would take trillions of years to crack. Length matters more than clever symbols: every extra character multiplies the work.',
    mist: [
      'Reusing passwords — One breach exposes every account.',
      'Short passwords with symbols — Length beats complexity.',
      'Storing them in a note — Use a password manager.',
    ],
    tips: [
      'Use **16 characters or more** and let a password manager remember them.',
      'Add a second factor wherever you can.',
      'Protect your inbox with a {{temp-mail|temporary email}} for sites you do not trust.',
    ],
    faq: [
      ['How long should a password be?', 'At least 12 characters, and 16 or more for important accounts. Longer is stronger.'],
      ['Are generated passwords safe?', 'Yes, if the generator runs on your device and uses a cryptographic source of randomness, as this one does.'],
    ],
  },
  'ip-subnet-calculator': {
    h: 'IP Subnet Calculator: Network, Broadcast and Host Range From CIDR',
    lede: 'Is 192.168.10.37 in the same network as 192.168.10.200? A subnet calculator answers in a second: network address, broadcast, usable hosts and the mask from an IP and a CIDR prefix.',
    kw: 'IP subnet calculator, CIDR calculator, subnet mask calculator, usable hosts',
    wiki: 'Subnet',
    use: [
      'Network design — Plan subnets for offices and labs.',
      'Study and certification — Check subnetting answers.',
      'Troubleshooting — Confirm whether two hosts share a network.',
    ],
    read: 'For 192.168.10.37 /24 the network is 192.168.10.0/24 with a mask of 255.255.255.0, a wildcard of 0.0.0.255 and a broadcast of 192.168.10.255. There are 254 usable hosts, from 192.168.10.1 upwards. A /24 always leaves 8 host bits, 2⁸ − 2 = 254 usable addresses.',
    mist: [
      'Forgetting network and broadcast — They are not usable host addresses.',
      'Mixing the mask and the prefix — /24 equals 255.255.255.0.',
      'Overlapping subnets — Plan address space so ranges do not collide.',
    ],
    tips: [
      'Each **extra prefix bit halves** the number of hosts.',
      'Estimate transfer speeds with the {{bandwidth-calculator}}.',
      'Work in binary with the {{binary-calculator}}.',
    ],
    faq: [
      ['What is CIDR notation?', 'A way to write an IP address with its network prefix length, such as 192.168.10.0/24.'],
      ['How many hosts are in a /24?', '254 usable host addresses, out of 256 total.'],
    ],
  },
  'url-encode-decode': {
    h: 'URL Encode and Decode: Fix Broken Links and Query Strings',
    lede: 'Spaces, ampersands and emoji break links unless they are encoded. Percent-encoding makes them safe, and this tool encodes or decodes a whole URL or a single value, right in your browser.',
    kw: 'URL encode, URL decode, percent encoding, encodeURIComponent online',
    wiki: 'Percent-encoding',
    use: [
      'Building links — Encode a value before adding it to a query string.',
      'Debugging — Decode a long link to read its parts.',
      'APIs and forms — See what gets sent over the wire.',
    ],
    read: 'Encoding the string "https://example.com/search?q=cats & dogs&lang=en#top" as a component turns every special character into a %XX code, so the space becomes %20 and the & becomes %26. The 52 characters grow to 76. Use the full-URL mode instead when you want to keep the slashes and question marks.',
    mist: [
      'Encoding the whole URL as a component — It breaks the structure.',
      'Double encoding — Encoding twice turns % into %25.',
      'Forgetting the plus sign — In forms a space can appear as +.',
    ],
    tips: [
      'Encode **each value** separately, then join with & and =.',
      'Encode binary data with the {{base64-encode-decode}}.',
      'Create secure tokens with the {{password-generator}}.',
    ],
    faq: [
      ['What is URL encoding?', 'Replacing unsafe characters with a percent sign followed by two hexadecimal digits, such as %20 for a space.'],
      ['What is the difference between encodeURI and encodeURIComponent?', 'encodeURI keeps characters that structure a URL, while encodeURIComponent encodes them too, for use on single values.'],
    ],
  },
};
