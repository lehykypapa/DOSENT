export type EraType = '선사시대' | '청동기·고조선' | '삼국시대' | '통일신라·고려';

export type VoicePerspective = 'artifact' | 'curator';
export type AudioSourceType = 'tts' | 'recording';
export type TtsVoiceName = 'Kore' | 'Puck' | 'Zephyr' | 'Charon' | 'Fenrir';

export interface ArtifactQuiz {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ArtifactTemplate {
  key: string;
  accessionNo: string;
  era: EraType;
  name: string;
  englishName: string;
  periodLabel: string;
  discoverySite: string;
  material: string;
  designation: string;
  imageUrl: string;
  defaultArtifactScript: string;
  defaultCuratorScript: string;
  defaultTtsVoice: TtsVoiceName;
  defaultTtsStyle: string;
  studyFacts: string[];
  quiz: ArtifactQuiz;
}

export interface ExhibitData {
  id: string;
  museumId: string;
  ownerId: string;
  isPublished: boolean;
  artifactKey: string;
  era: EraType;
  name: string;
  periodLabel: string;
  imageUrl: string;
  voicePerspective: VoicePerspective;
  script: string;
  audioSource: AudioSourceType;
  ttsVoice: TtsVoiceName;
  ttsStyle: string;
  recordedAudioBase64: string;
  recordedMimeType: string;
  displayOrder: number;
  updatedAt?: unknown;
}

export interface MuseumData {
  id: string;
  ownerId: string;
  curatorName: string;
  title: string;
  subtitle: string;
  schoolGrade: string;
  isPublished: boolean;
  artifactCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GuestbookNote {
  id: string;
  museumId: string;
  museumPublished: boolean;
  authorId: string;
  authorName: string;
  message: string;
  favoriteArtifactName: string;
  createdAt?: unknown;
}
