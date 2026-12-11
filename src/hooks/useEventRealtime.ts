"use client";

import { useCallback, useEffect, useState } from "react";
import { collection, doc, onSnapshot } from "firebase/firestore";
import { getFirestoreDb } from "@/lib/firebase/client";
import {
  mapBusyDateDoc,
  mapEventDoc,
  mapParticipantDoc,
  mapVenueDoc,
} from "@/lib/firebase/repository";
import type {
  BusyDateDocument,
  EventDocument,
  ParticipantDocument,
  VenueDocument,
} from "@/types/event";

export interface EventRealtimeState {
  event: EventDocument | null;
  participants: ParticipantDocument[];
  busyDates: BusyDateDocument[];
  venues: VenueDocument[];
  loading: boolean;
  notFound: boolean;
  error: string | null;
  isOffline: boolean;
  retry: () => void;
}

export function useEventRealtime(eventId: string): EventRealtimeState {
  const [event, setEvent] = useState<EventDocument | null>(null);
  const [participants, setParticipants] = useState<ParticipantDocument[]>([]);
  const [busyDates, setBusyDates] = useState<BusyDateDocument[]>([]);
  const [venues, setVenues] = useState<VenueDocument[]>([]);
  const [eventLoaded, setEventLoaded] = useState(false);
  const [participantsLoaded, setParticipantsLoaded] = useState(false);
  const [busyLoaded, setBusyLoaded] = useState(false);
  const [venuesLoaded, setVenuesLoaded] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attemptKey, setAttemptKey] = useState(0);
  const [isOffline, setIsOffline] = useState(false);

  const retry = useCallback(() => {
    setAttemptKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOffline(!window.navigator.onLine);
    const handleOnline = () => {
      setIsOffline(false);
      setAttemptKey((prev) => prev + 1);
    };
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    const cleanId = eventId.trim();
    if (!cleanId || cleanId.length < 8 || cleanId.length > 64) {
      setEvent(null);
      setNotFound(true);
      setEventLoaded(true);
      return;
    }

    const db = getFirestoreDb();
    setEventLoaded(false);
    setParticipantsLoaded(false);
    setBusyLoaded(false);
    setVenuesLoaded(false);
    setNotFound(false);
    setError(null);

    const unsubEvent = onSnapshot(
      doc(db, "events", cleanId),
      (snap) => {
        if (!snap.exists()) {
          setEvent(null);
          setNotFound(true);
        } else {
          setEvent(
            mapEventDoc(snap.id, snap.data() as Record<string, unknown>)
          );
          setNotFound(false);
        }
        setError(null);
        setEventLoaded(true);
      },
      (err) => {
        console.error("[QACHON.UZ] Event snapshot error:", err);
        setError(
          "Internet aloqasi sust yoki uzilgan ko‘rinadi. Qayta urinib ko‘ring."
        );
        setEventLoaded(true);
      }
    );

    const unsubParticipants = onSnapshot(
      collection(db, "events", cleanId, "participants"),
      (snap) => {
        const list = snap.docs
          .map((d) =>
            mapParticipantDoc(d.id, d.data() as Record<string, unknown>)
          )
          .sort((a, b) => a.fullName.localeCompare(b.fullName, "uz"));
        setParticipants(list);
        setParticipantsLoaded(true);
      },
      (err) => {
        console.error("[QACHON.UZ] Participants snapshot error:", err);
        setParticipantsLoaded(true);
      }
    );

    const unsubBusy = onSnapshot(
      collection(db, "events", cleanId, "busyDates"),
      (snap) => {
        const list = snap.docs.map((d) =>
          mapBusyDateDoc(d.id, d.data() as Record<string, unknown>)
        );
        setBusyDates(list);
        setBusyLoaded(true);
      },
      (err) => {
        console.error("[QACHON.UZ] BusyDates snapshot error:", err);
        setBusyLoaded(true);
      }
    );

    const unsubVenues = onSnapshot(
      collection(db, "events", cleanId, "venues"),
      (snap) => {
        const list = snap.docs
          .map((d) => mapVenueDoc(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => {
            if (b.voterIds.length !== a.voterIds.length) {
              return b.voterIds.length - a.voterIds.length;
            }
            return a.name.localeCompare(b.name, "uz");
          });
        setVenues(list);
        setVenuesLoaded(true);
      },
      (err) => {
        console.error("[QACHON.UZ] Venues snapshot error:", err);
        setVenuesLoaded(true);
      }
    );

    return () => {
      unsubEvent();
      unsubParticipants();
      unsubBusy();
      unsubVenues();
    };
  }, [eventId, attemptKey]);

  return {
    event,
    participants,
    busyDates,
    venues,
    loading: !(
      eventLoaded &&
      (notFound ||
        Boolean(error) ||
        (participantsLoaded && busyLoaded && venuesLoaded))
    ),
    notFound,
    error,
    isOffline,
    retry,
  };
}
