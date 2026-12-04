import { useContext } from 'react';
import { CampaignContext } from '../contexts/CampaignContext';

/** Stored campaigns and the one being played (spec 018). */
const useCampaign = () => {
  const context = useContext(CampaignContext);
  if (!context) {
    throw new Error('useCampaign must be used within a CampaignProvider');
  }
  return context;
};

export default useCampaign;
