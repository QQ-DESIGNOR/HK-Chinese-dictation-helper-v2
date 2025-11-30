
import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { RobotEmotion } from '../types';

interface MascotProps {
  emotion: RobotEmotion;
  onClick?: () => void;
}

// Pre-defined cute candy palettes
const PALETTES = [
  { body: '#FDA4AF', belly: '#FFE4E6', dark: '#BE123C' }, // Pink (Rose)
  { body: '#93C5FD', belly: '#DBEAFE', dark: '#1D4ED8' }, // Blue (Sky)
  { body: '#C4B5FD', belly: '#EDE9FE', dark: '#6D28D9' }, // Purple (Violet)
  { body: '#86EFAC', belly: '#DCFCE7', dark: '#15803D' }, // Green (Emerald)
  { body: '#FDBA74', belly: '#FFEDD5', dark: '#C2410C' }, // Orange (Amber)
  { body: '#FDE047', belly: '#FEF9C3', dark: '#854D0E' }, // Yellow (Electric/Pikachu-ish)
];

const EAR_TYPES = ['cat', 'bear', 'rabbit', 'electric'] as const;

const Mascot: React.FC<MascotProps> = ({ emotion, onClick }) => {
  // Randomize traits on mount
  const traits = useMemo(() => {
    const type = EAR_TYPES[Math.floor(Math.random() * EAR_TYPES.length)];
    
    // If type is 'electric', force the Yellow palette to look like Pikachu
    let palette;
    if (type === 'electric') {
       palette = PALETTES[5]; // Yellow
    } else {
       // Random palette for others, excluding yellow to keep electric unique? 
       // Or allow yellow for others too. Let's exclude yellow for others to make electric special.
       palette = PALETTES[Math.floor(Math.random() * (PALETTES.length - 1))];
    }

    return { palette, type };
  }, []);

  const { palette, type } = traits;

  // Animation variants
  const bodyVariants = {
    idle: { 
      y: [0, -3, 0], 
      scaleY: [1, 1.02, 1], // Breathing effect
      transition: { repeat: Infinity, duration: 2.5, ease: "easeInOut" } 
    },
    happy: { 
      y: [0, -20, 0], 
      scaleY: [1, 0.9, 1.1, 1], // Bouncy jump
      transition: { repeat: Infinity, duration: 0.5 } 
    },
    speaking: { 
      y: [0, -4, 0], 
      scaleY: [1, 1.05, 0.95, 1], // Jelly-like squish
      transition: { repeat: Infinity, duration: 0.6, ease: "easeInOut" } 
    },
    thinking: { 
      rotate: [0, 5, -5, 0], 
      transition: { repeat: Infinity, duration: 2, ease: "easeInOut" }
    },
    sad: { 
      y: 10, 
      scaleY: 0.95 
    },
  };

  const eyeVariants = {
    idle: { scaleY: [1, 1, 0.1, 1], transition: { repeat: Infinity, repeatDelay: 3.5, duration: 0.2 } },
    happy: { scaleY: 0.2, scaleX: 1.2 }, 
    thinking: { x: [0, 2, -2, 0], transition: { repeat: Infinity, duration: 1 } },
    speaking: { scaleY: [1, 1, 0.1, 1], transition: { repeat: Infinity, repeatDelay: 2, duration: 0.2 } },
    sad: { scaleY: 0.5, rotate: -10 },
  };

  const tailVariants = {
    idle: { rotate: [0, 5, 0], transition: { repeat: Infinity, duration: 2 } },
    happy: { rotate: [0, 20, -20, 0], transition: { repeat: Infinity, duration: 0.3 } },
    speaking: { rotate: [0, 10, 0], transition: { repeat: Infinity, duration: 0.5 } },
  };

  return (
    <motion.div 
      className="relative w-48 h-48 cursor-pointer flex items-center justify-center"
      onClick={onClick}
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
    >
      <motion.svg 
        viewBox="0 0 200 200" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
        animate={bodyVariants[emotion] as any}
      >
        {/* Tail (Behind Body) */}
        {type === 'electric' && (
          <motion.path 
            d="M160 120 L180 90 L160 95 L190 50 L170 55" 
            stroke={palette.dark} 
            strokeWidth="6" 
            strokeLinecap="round" 
            strokeLinejoin="round"
            fill="none"
            initial={{ rotate: 0, originX: 160, originY: 120 }}
            animate={tailVariants[emotion === 'thinking' ? 'idle' : emotion === 'sad' ? 'idle' : emotion] as any}
          />
        )}
        {type === 'cat' && (
           <motion.path 
             d="M150 130 Q180 130 180 90" 
             stroke={palette.dark} 
             strokeWidth="6" 
             strokeLinecap="round"
             fill="none"
             animate={{ rotate: [0, 5, 0] }}
             transition={{ repeat: Infinity, duration: 3 }}
           />
        )}

        {/* Ears group */}
        <g transform="translate(0, 10)">
          {type === 'cat' && (
             <>
               <path d="M50 80 L30 30 L80 60" fill={palette.body} stroke={palette.dark} strokeWidth="4" strokeLinejoin="round"/>
               <path d="M150 80 L170 30 L120 60" fill={palette.body} stroke={palette.dark} strokeWidth="4" strokeLinejoin="round"/>
             </>
          )}
          {type === 'bear' && (
             <>
               <circle cx="40" cy="50" r="25" fill={palette.body} stroke={palette.dark} strokeWidth="4" />
               <circle cx="160" cy="50" r="25" fill={palette.body} stroke={palette.dark} strokeWidth="4" />
               <circle cx="40" cy="50" r="10" fill={palette.belly} />
               <circle cx="160" cy="50" r="10" fill={palette.belly} />
             </>
          )}
          {type === 'rabbit' && (
             <>
               <ellipse cx="60" cy="40" rx="15" ry="40" fill={palette.body} stroke={palette.dark} strokeWidth="4" transform="rotate(-15 60 80)" />
               <ellipse cx="140" cy="40" rx="15" ry="40" fill={palette.body} stroke={palette.dark} strokeWidth="4" transform="rotate(15 140 80)" />
             </>
          )}
          {type === 'electric' && (
             <>
               {/* Left Ear */}
               <path d="M50 70 L20 20 Q40 30 70 50" fill={palette.body} stroke={palette.dark} strokeWidth="4" strokeLinejoin="round"/>
               {/* Black Tip Left */}
               <path d="M28 28 L20 20 L35 25 Z" fill={palette.dark} />
               
               {/* Right Ear */}
               <path d="M150 70 L180 20 Q160 30 130 50" fill={palette.body} stroke={palette.dark} strokeWidth="4" strokeLinejoin="round"/>
               {/* Black Tip Right */}
               <path d="M172 28 L180 20 L165 25 Z" fill={palette.dark} />
             </>
          )}
        </g>

        {/* Body */}
        <rect x="40" y="60" width="120" height="110" rx="45" fill={palette.body} stroke={palette.dark} strokeWidth="4" />
        <ellipse cx="100" cy="135" rx="35" ry="25" fill={palette.belly} opacity="0.8" />

        {/* Face */}
        <g transform="translate(0, 10)">
            <motion.g animate={eyeVariants[emotion]}>
              <ellipse cx="75" cy="95" rx="8" ry="10" fill="#1E293B" />
              <circle cx="78" cy="92" r="3" fill="white" />
              <ellipse cx="125" cy="95" rx="8" ry="10" fill="#1E293B" />
              <circle cx="128" cy="92" r="3" fill="white" />
            </motion.g>

            {/* Cheeks - Red for Electric, Pink for others */}
            <ellipse cx="60" cy="110" rx="9" ry="7" fill={type === 'electric' ? '#EF4444' : '#FDA4AF'} opacity="0.8" />
            <ellipse cx="140" cy="110" rx="9" ry="7" fill={type === 'electric' ? '#EF4444' : '#FDA4AF'} opacity="0.8" />

            {/* Nose (Tiny dot) */}
            <circle cx="100" cy="100" r="1.5" fill="#1E293B" />

            <g transform="translate(100, 110)">
              {emotion === 'speaking' ? (
                <motion.path 
                  d="M-10 0 Q0 10 10 0 Q0 15 -10 0" 
                  fill="#1E293B"
                  animate={{ d: ["M-10 0 Q0 5 10 0 Q0 5 -10 0", "M-10 0 Q0 15 10 0 Q0 20 -10 0"] }}
                  transition={{ repeat: Infinity, duration: 0.3 }}
                />
              ) : emotion === 'happy' ? (
                <path d="M-12 -2 Q0 12 12 -2" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" fill="none" />
              ) : emotion === 'sad' ? (
                <path d="M-12 8 Q0 -2 12 8" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" fill="none" />
              ) : (
                <path d="M-5 0 Q0 5 5 0" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" fill="none" />
              )}
            </g>
        </g>

        {/* Hands */}
        <motion.circle cx="45" cy="120" r="12" fill={palette.body} stroke={palette.dark} strokeWidth="3" 
           animate={emotion === 'happy' ? { y: -10 } : {}} 
        />
        <motion.circle cx="155" cy="120" r="12" fill={palette.body} stroke={palette.dark} strokeWidth="3" 
           animate={emotion === 'speaking' ? { y: [0, -5, 0] } : emotion === 'happy' ? { y: -10 } : {}}
           transition={{ repeat: Infinity, duration: 0.6 }}
        />
      </motion.svg>
      
      {emotion === 'speaking' && (
        <motion.div 
          className="absolute -top-2 -right-2 bg-white px-3 py-1 rounded-full shadow-md border-2"
          style={{ borderColor: palette.dark, color: palette.dark }}
          initial={{ opacity: 0, scale: 0, rotate: -10 }}
          animate={{ opacity: 1, scale: 1, rotate: 10 }}
        >
          <span className="text-xl font-bold">~ ♪</span>
        </motion.div>
      )}
    </motion.div>
  );
};

export default Mascot;
