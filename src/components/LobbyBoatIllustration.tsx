import React from 'react';

interface LobbyBoatIllustrationProps {
  className?: string;
}

/** Ilustración del bote salvavidas con su tripulación (public/illustrations/bote-salvavidas.jpg). */
export const LobbyBoatIllustration: React.FC<LobbyBoatIllustrationProps> = ({
  className = 'h-auto w-full',
}) => (
  <img
    src="./illustrations/bote-salvavidas.jpg"
    width={1152}
    height={864}
    alt="Bote salvavidas inflable de 3iS con cinco tripulantes debatiendo sobre las olas: una reina, un científico, un superhéroe, un oficinista y un guardia"
    className={className}
    decoding="async"
  />
);
