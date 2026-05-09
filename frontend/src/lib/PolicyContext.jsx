import React, { createContext, useContext, useState } from 'react';
import { uploadPolicy, segmentPolicy, extractControls, activateControls } from './api';
import { supabase } from './supabase';

const PolicyContext = createContext();

export const usePolicy = () => useContext(PolicyContext);

export const PolicyProvider = ({ children }) => {
  const [wizardOpen, setWizardOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [policyId, setPolicyId] = useState(null);
  const [segmentData, setSegmentData] = useState(null);
  const [extractedControls, setExtractedControls] = useState(null);
  const [activationResult, setActivationResult] = useState(null);
  const [stepLoading, setStepLoading] = useState(false);
  const [error, setError] = useState('');

  const resetWizard = () => {
    setWizardOpen(false);
    setStep(0);
    setPolicyId(null);
    setSegmentData(null);
    setExtractedControls(null);
    setActivationResult(null);
    setError('');
  };

  const handleUpload = async (file, framework) => {
    try {
      setUploading(true);
      setError('');
      const { data: userData } = await supabase.auth.getUser();
      const uploadedBy = userData?.user?.id || 'unknown';
      const res = await uploadPolicy(file, framework, uploadedBy);
      setPolicyId(res.policy_id || res.id);
      
      const segRes = await segmentPolicy(res.policy_id || res.id);
      setSegmentData(segRes.clauses || segRes || []);
      setStep(1);
    } catch (err) {
      setError(err.message || 'Failed to upload');
    } finally {
      setUploading(false);
    }
  };

  const handleUploaded = handleUpload;

  const handleSegmentNext = async (selectedClauses) => {
    try {
      setStepLoading(true);
      setError('');
      const res = await extractControls(policyId, selectedClauses);
      setExtractedControls(res.controls || res || []);
      setStep(2);
    } catch (err) {
      setError(err.message || 'Failed to extract controls');
    } finally {
      setStepLoading(false);
    }
  };

  const handleExcludeClause = (clauseId) => {
    if (!segmentData) return;
    setSegmentData(segmentData.filter(c => c.id !== clauseId && c.clause_id !== clauseId));
  };

  const handleUpdateControl = (updatedControl) => {
    if (!extractedControls) return;
    setExtractedControls(extractedControls.map(c => 
      (c.id === updatedControl.id || c.control_id === updatedControl.control_id) ? updatedControl : c
    ));
  };

  const handleActivate = async () => {
    try {
      setStepLoading(true);
      setError('');
      const res = await activateControls(policyId, extractedControls);
      setActivationResult(res);
      setStep(3);
    } catch (err) {
      setError(err.message || 'Failed to activate controls');
    } finally {
      setStepLoading(false);
    }
  };

  const value = {
    wizardOpen, setWizardOpen,
    step, setStep,
    uploading, setUploading,
    policyId, setPolicyId,
    segmentData, setSegmentData,
    extractedControls, setExtractedControls,
    activationResult, setActivationResult,
    stepLoading, setStepLoading,
    error, setError,
    handleUpload,
    handleUploaded,
    handleSegmentNext,
    handleExcludeClause,
    handleUpdateControl,
    handleActivate,
    resetWizard
  };

  return <PolicyContext.Provider value={value}>{children}</PolicyContext.Provider>;
};
