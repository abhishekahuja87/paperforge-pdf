import React from 'react';
import CardsMaker from './CardsMaker';
/** The card maker opened on "Single page to colour". It has its own address so people searching for a colouring page find it. */
const ColouringCard: React.FC = () => <CardsMaker mode="card" startFlat />;
export default ColouringCard;
