export const PGX_MANUAL_EXTRACTION_CODE = 'PGX_MANUAL_EXTRACTION';
export const PGX_MANUAL_EXTRACTION_SAMPLE_STARTER = 10;
export const PGX_MANUAL_EXTRACTION_MAX_SAMPLES = 48;
export const PGX_MANUAL_EXTRACTION_OBJECTIVE =
  'To perform DNA extraction to obtain pure and high-quality DNA from the saliva/ blood sample for downstream pharmacogenetic testing and analysis.';
export const PGX_MANUAL_EXTRACTION_NOTE =
  'Note: Elution in two steps may increase the overall yield.';
export const PGX_MANUAL_EXTRACTION_PROTOCOL = [
  'Add 500µl of TE buffer to the saliva samples if the sample volume is low and mildly vortex it.',
  'If the sample is blood, then aliquot 200 µl in a 1.5ml centrifuge tube.',
  'Add 20µl Proteinase K to the sample and heat it at 50-60 °C.',
  'Transfer approx. 500µl of sample from the Saliva Protect tube to a fresh 1.5ml microcentrifuge tube with the help of a Pasteur pipette.',
  'To 500µl of sample, add 500µl of Digestion buffer (200µl for blood) and 100µl bead solution, and mix by vortexing for 15 minutes at medium speed at room temperature. Make sure the beads do not settle down while vortexing.',
  'Place the tube on a magnetic stand and wait 3 minutes for the beads to settle on the tube wall. After settling, remove the solution by pipette aspiration.',
  'Remove the tube from the magnetic stand, add 750µl of Wash buffer 1, and mix by pipetting. Wait for 2 minutes. After the beads settle, discard the clear solution by aspiration.',
  'Repeat step 7 with Wash buffer 2(O) and Wash buffer 2(R). (Total 3 washes)',
  'Remove the liquid completely by pipette aspiration.',
  'Air dry for 5-10 minutes.',
  'Remove the tube from the magnetic stand and add 50µl of elution buffer. Mix by pipetting, vortex the tubes at medium speed for 5 minutes, briefly spin the tubes, place the tube on a magnetic stand for 5 minutes, then transfer it to a fresh 1.5ml microcentrifuge tube.',
  'Again, add 50µL of elution buffer to the bead pellet, mix by pipetting, and vortex for 5 minutes. Transfer to the previously stored tube, store at 4°C.',
  'Check QC for extraction in 0.8% gel by loading 5µl of gDNA + 1µl loading dye and store the samples at 4°C for PCR set up.',
  'After running the gel, place the gel on the UV transilluminator and open the camera app on the available laboratory phone. Select the monochrome filter in the camera and take an image of the gel.',
  'Label the gel image with the sample ID in each well.',
  'Now Invert the image, take a print out, cut and stick the picture in your lab notebook or if it is the DNA QC of patient samples then document the results in protocol sheets and upload results in LIMS.',
] as const;

export type PgxManualExtractionSample = {
  sampleId: string;
  labId: string;
  sampleType: string;
  label: string;
};

export type PgxManualExtractionResult = {
  labId: string;
  concentration: string;
  a260280: string;
  a260230: string;
};

export type PgxManualExtractionReagent = {
  description: string;
  make: string;
  catalogNumber: string;
  volume: string;
};

export type PgxManualExtractionInstrument = {
  description: string;
  make: string;
  idNo: string;
};

export type PgxManualExtractionPlastic = {
  description: string;
  catalogNumber: string;
  make: string;
  quantity: string;
};

export type PgxManualExtractionPayload = {
  refId: string;
  name: string;
  designation: string;
  employeeId: string;
  testName: string;
  testNo: string;
  formDate: string;
  qcBatch: string;
  reagents: PgxManualExtractionReagent[];
  instruments: PgxManualExtractionInstrument[];
  plastics: PgxManualExtractionPlastic[];
  samples: PgxManualExtractionSample[];
  results: PgxManualExtractionResult[];
  performedBy: string;
  verifiedBy: string;
};

export type PgxManualExtractionRecord = {
  id: string;
  departmentId: string;
  fileNumber: string;
  documentId: string;
  version: string;
  status: 'draft' | 'completed';
  createdByName: string;
  createdByDesignation: string;
  payload: PgxManualExtractionPayload;
  gelImage: { fileName: string; contentType: string } | null;
  startedAt: string;
  updatedAt: string;
  completedAt: string | null;
  uploaded: boolean;
};

export type PgxManualExtractionList = {
  records: PgxManualExtractionRecord[];
};

export type PgxManualExtractionLookups = {
  references: Array<{ fileNumber: string; fileName: string }>;
  employees: Array<{ id: string; name: string; designation: string; employeeId: string }>;
};

export function emptyPgxManualExtractionSample(): PgxManualExtractionSample {
  return { sampleId: '', labId: '', sampleType: '', label: '' };
}

export function resultsForSamples(
  samples: PgxManualExtractionSample[],
  previous: PgxManualExtractionResult[],
): PgxManualExtractionResult[] {
  const unused = [...previous];
  const filled = samples.filter((sample) => sample.labId);
  return filled.map((sample, index) => {
    const matchIndex = unused.findIndex((row) => row.labId === sample.labId);
    const indexed = previous[index];
    const match =
      matchIndex >= 0
        ? unused.splice(matchIndex, 1)[0]
        : indexed && !filled.some((item) => item.labId === indexed.labId)
          ? indexed
          : null;
    return {
      labId: sample.labId,
      concentration: match?.concentration ?? '',
      a260280: match?.a260280 ?? '',
      a260230: match?.a260230 ?? '',
    };
  });
}
