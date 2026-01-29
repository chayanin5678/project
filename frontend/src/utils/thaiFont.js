// Thai Font Configuration for jsPDF
export const loadThaiFont = async (doc) => {
  try {
    // Load font file
    const response = await fetch('/assets/fonts/TH Sarabun New Regular.ttf');
    const fontData = await response.arrayBuffer();
    const base64Font = btoa(
      new Uint8Array(fontData).reduce((data, byte) => data + String.fromCharCode(byte), '')
    );
    
    // Add font to jsPDF
    doc.addFileToVFS('THSarabunNew.ttf', base64Font);
    doc.addFont('THSarabunNew.ttf', 'THSarabunNew', 'normal');
    doc.setFont('THSarabunNew');
    
    return true;
  } catch (error) {
    console.error('Failed to load Thai font:', error);
    return false;
  }
};
