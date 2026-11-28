import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { ExhibitData, GuestbookNote, MuseumData } from '../types/museum';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '');
  return (cleaned || `id_${Date.now()}`).slice(0, 128);
}

export async function publishMuseumToFirestore(
  museumDraft: MuseumData,
  exhibitsDraft: ExhibitData[],
  existingMuseumId?: string | null,
): Promise<{ museumId: string; museum: MuseumData; exhibits: ExhibitData[] }> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('박물관을 퍼블리싱하려면 먼저 Google 계정으로 로그인해 주세요.');
  }

  const museumId = existingMuseumId
    ? sanitizeId(existingMuseumId)
    : sanitizeId(`museum_${user.uid.slice(0, 8)}_${Date.now().toString(36)}`);

  const museumRef = doc(db, 'museums', museumId);
  const cleanTitle = museumDraft.title.trim().slice(0, 80) || '우리들의 유물 박물관';
  const cleanCurator = museumDraft.curatorName.trim().slice(0, 60) || user.displayName || '학생 큐레이터';
  const cleanSubtitle = museumDraft.subtitle.trim().slice(0, 180);
  const cleanGrade = museumDraft.schoolGrade.trim().slice(0, 40);
  const validExhibits = exhibitsDraft.slice(0, 40);

  let isUpdate = false;
  let existingExhibitIds: string[] = [];
  try {
    const existingSnap = await getDoc(museumRef);
    isUpdate = existingSnap.exists() && existingSnap.data()?.ownerId === user.uid;
    if (isUpdate) {
      const exSnap = await getDocs(
        query(collection(db, 'museums', museumId, 'exhibits'), where('ownerId', '==', user.uid)),
      );
      existingExhibitIds = exSnap.docs.map((d) => d.id);
    }
  } catch {
    isUpdate = false;
  }

  try {
    const batch = writeBatch(db);

    if (isUpdate) {
      batch.update(museumRef, {
        curatorName: cleanCurator,
        title: cleanTitle,
        subtitle: cleanSubtitle,
        schoolGrade: cleanGrade,
        isPublished: true,
        artifactCount: validExhibits.length,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(museumRef, {
        id: museumId,
        ownerId: user.uid,
        curatorName: cleanCurator,
        title: cleanTitle,
        subtitle: cleanSubtitle,
        schoolGrade: cleanGrade,
        isPublished: true,
        artifactCount: validExhibits.length,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const nextIds = new Set<string>();
    const savedExhibits: ExhibitData[] = validExhibits.map((ex, index) => {
      const exhibitId = sanitizeId(ex.id || `exhibit_${ex.artifactKey}`);
      nextIds.add(exhibitId);
      const exhibitRef = doc(db, 'museums', museumId, 'exhibits', exhibitId);

      // Keep recorded audio strictly within Firestore rule limit (350,000 chars)
      const safeAudio =
        ex.audioSource === 'recording' && ex.recordedAudioBase64.length <= 350000
          ? ex.recordedAudioBase64
          : '';
      const safeAudioSource = safeAudio ? 'recording' : ex.audioSource === 'recording' ? 'tts' : ex.audioSource;

      const payload: ExhibitData = {
        id: exhibitId,
        museumId,
        ownerId: user.uid,
        isPublished: true,
        artifactKey: ex.artifactKey.slice(0, 64),
        era: ex.era,
        name: ex.name.slice(0, 80),
        periodLabel: ex.periodLabel.slice(0, 60),
        imageUrl: ex.imageUrl.slice(0, 200000),
        voicePerspective: ex.voicePerspective,
        script: ex.script.trim().slice(0, 1200) || ex.name,
        audioSource: safeAudioSource,
        ttsVoice: ex.ttsVoice,
        ttsStyle: (ex.ttsStyle || '').slice(0, 120),
        recordedAudioBase64: safeAudio,
        recordedMimeType: safeAudio ? (ex.recordedMimeType || 'audio/webm').slice(0, 60) : '',
        displayOrder: index,
      };

      batch.set(exhibitRef, {
        ...payload,
        updatedAt: serverTimestamp(),
      });

      return payload;
    });

    for (const oldId of existingExhibitIds) {
      if (!nextIds.has(oldId)) {
        batch.delete(doc(db, 'museums', museumId, 'exhibits', oldId));
      }
    }

    await batch.commit();

    return {
      museumId,
      museum: {
        id: museumId,
        ownerId: user.uid,
        curatorName: cleanCurator,
        title: cleanTitle,
        subtitle: cleanSubtitle,
        schoolGrade: cleanGrade,
        isPublished: true,
        artifactCount: savedExhibits.length,
      },
      exhibits: savedExhibits,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `museums/${museumId}`);
  }
}

export async function fetchMuseumWithExhibits(
  museumId: string,
): Promise<{ museum: MuseumData; exhibits: ExhibitData[] } | null> {
  const cleanId = sanitizeId(museumId);
  const museumPath = `museums/${cleanId}`;
  try {
    const museumSnap = await getDoc(doc(db, 'museums', cleanId));
    if (!museumSnap.exists()) {
      return null;
    }
    const museum = museumSnap.data() as MuseumData;

    const exhibitsPath = `museums/${cleanId}/exhibits`;
    const exhibitsQuery = museum.isPublished
      ? query(
          collection(db, 'museums', cleanId, 'exhibits'),
          where('isPublished', '==', true),
        )
      : query(
          collection(db, 'museums', cleanId, 'exhibits'),
          where('ownerId', '==', auth.currentUser?.uid || ''),
        );

    const exhibitsSnap = await getDocs(exhibitsQuery);
    const exhibits = exhibitsSnap.docs
      .map((d) => d.data() as ExhibitData)
      .sort((a, b) => a.displayOrder - b.displayOrder);

    if (!exhibits.length) {
      throw new Error(`No exhibits found at ${exhibitsPath}`);
    }

    return { museum, exhibits };
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('No exhibits found')) {
      return null;
    }
    handleFirestoreError(error, OperationType.GET, museumPath);
  }
}

export async function fetchPublishedMuseums(): Promise<MuseumData[]> {
  const path = 'museums';
  try {
    const q = query(
      collection(db, 'museums'),
      where('isPublished', '==', true),
      orderBy('updatedAt', 'desc'),
      limit(24),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as MuseumData);
  } catch (error) {
    // Fallback without orderBy if composite index isn't created yet
    try {
      const qFallback = query(
        collection(db, 'museums'),
        where('isPublished', '==', true),
        limit(24),
      );
      const snap = await getDocs(qFallback);
      return snap.docs.map((d) => d.data() as MuseumData);
    } catch (innerError) {
      handleFirestoreError(innerError ?? error, OperationType.LIST, path);
    }
  }
}

export async function fetchMyMuseums(uid: string): Promise<MuseumData[]> {
  const path = 'museums';
  try {
    const q = query(
      collection(db, 'museums'),
      where('ownerId', '==', uid),
      limit(12),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as MuseumData);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchGuestbookNotes(museumId: string): Promise<GuestbookNote[]> {
  const cleanId = sanitizeId(museumId);
  const path = `museums/${cleanId}/guestbook`;
  try {
    const q = query(
      collection(db, 'museums', cleanId, 'guestbook'),
      where('museumPublished', '==', true),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as GuestbookNote);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addGuestbookNote(
  museumId: string,
  authorName: string,
  message: string,
  favoriteArtifactName: string,
): Promise<GuestbookNote> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('방명록을 남기려면 Google 계정으로 로그인해 주세요.');
  }
  const cleanMuseumId = sanitizeId(museumId);
  const noteId = sanitizeId(`note_${user.uid.slice(0, 6)}_${Date.now().toString(36)}`);
  const path = `museums/${cleanMuseumId}/guestbook/${noteId}`;

  const noteData: GuestbookNote = {
    id: noteId,
    museumId: cleanMuseumId,
    museumPublished: true,
    authorId: user.uid,
    authorName: authorName.trim().slice(0, 60) || user.displayName || '관람객',
    message: message.trim().slice(0, 300),
    favoriteArtifactName: favoriteArtifactName.trim().slice(0, 80),
  };

  try {
    await setDoc(doc(db, 'museums', cleanMuseumId, 'guestbook', noteId), {
      ...noteData,
      createdAt: serverTimestamp(),
    });
    return noteData;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
