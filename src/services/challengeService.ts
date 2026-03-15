import { doc, updateDoc, getDoc, increment } from 'firebase/firestore';
import { db } from '../firebase';
import { UserProfile, WasteType } from '../types';

const CHALLENGE_TYPES: WasteType[] = ['plastic', 'paper', 'glass', 'metal', 'organic'];

export async function getOrInitializeChallenge(profile: UserProfile): Promise<UserProfile['dailyChallenge']> {
  try {
    const today = new Date().toISOString().split('T')[0];
    
    if (profile.dailyChallenge && profile.dailyChallenge.lastReset === today) {
      return profile.dailyChallenge;
    }

    // Generate new challenge
    const type = CHALLENGE_TYPES[Math.floor(Math.random() * CHALLENGE_TYPES.length)];
    const target = Math.floor(Math.random() * 3) + 2; // 2 to 4 items
    
    const newChallenge = {
      type,
      target,
      current: 0,
      lastReset: today,
      completed: false
    };

    const userRef = doc(db, 'users', profile.uid);
    await updateDoc(userRef, {
      dailyChallenge: newChallenge
    });

    return newChallenge;
  } catch (error) {
    console.error('Error in getOrInitializeChallenge:', error);
    return profile.dailyChallenge;
  }
}

export async function updateChallengeProgress(profile: UserProfile, wasteType: WasteType): Promise<boolean> {
  try {
    const challenge = await getOrInitializeChallenge(profile);
    
    if (!challenge || challenge.completed || challenge.type !== wasteType) {
      return false;
    }

    const newCurrent = challenge.current + 1;
    const isCompleted = newCurrent >= challenge.target;
    
    const userRef = doc(db, 'users', profile.uid);
    const updates: any = {
      'dailyChallenge.current': newCurrent,
      'dailyChallenge.completed': isCompleted
    };

    if (isCompleted) {
      updates.points = increment(50); // 50 bonus points
    }

    await updateDoc(userRef, updates);
    return isCompleted;
  } catch (error) {
    console.error('Error in updateChallengeProgress:', error);
    return false;
  }
}
