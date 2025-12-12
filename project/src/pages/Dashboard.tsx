import { useState, useEffect } from 'react';
import { supabase, Event } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Calendar, LogOut, Plus } from 'lucide-react';
import { Calendar as CalendarComponent } from '../components/Calendar';
import { EventModal } from '../components/EventModal';

export function Dashboard() {
  const { user, signOut } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | undefined>();
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [saveLoading, setSaveLoading] = useState(false);

  useEffect(() => {
    fetchEvents();
  }, [user?.id]);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase.from('events').select('*').order('start_time', { ascending: true });

      if (error) throw error;
      setEvents(data || []);
    } catch (err) {
      console.error('Failed to fetch events:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    setSelectedEvent(undefined);
    setModalOpen(true);
  };

  const handleEventClick = (event: Event) => {
    setSelectedEvent(event);
    setSelectedDate(undefined);
    setModalOpen(true);
  };

  const handleSaveEvent = async (eventData: Omit<Event, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    try {
      setSaveLoading(true);

      if (selectedEvent) {
        const { error } = await supabase.from('events').update(eventData).eq('id', selectedEvent.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('events').insert([
          {
            ...eventData,
            user_id: user?.id,
          },
        ]);
        if (error) throw error;
      }

      await fetchEvents();
    } catch (err) {
      throw err;
    } finally {
      setSaveLoading(false);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    try {
      setSaveLoading(true);
      const { error } = await supabase.from('events').delete().eq('id', eventId);
      if (error) throw error;
      await fetchEvents();
    } catch (err) {
      throw err;
    } finally {
      setSaveLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (err) {
      console.error('Sign out failed:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your events...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Calendar className="w-8 h-8 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900">Event Looper</h1>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                setSelectedEvent(undefined);
                setSelectedDate(undefined);
                setModalOpen(true);
              }}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-lg transition"
            >
              <Plus className="w-5 h-5" />
              New Event
            </button>
            <span className="text-sm text-gray-600">{user?.email}</span>
            <button
              onClick={handleSignOut}
              className="p-2 hover:bg-gray-100 rounded-lg transition"
              title="Sign out"
            >
              <LogOut className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <CalendarComponent events={events} onDateClick={handleDateClick} onEventClick={handleEventClick} />
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 h-fit">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Upcoming Events</h2>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {events
                .filter(e => new Date(e.start_time) >= new Date())
                .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime())
                .slice(0, 10)
                .map(event => (
                  <div
                    key={event.id}
                    onClick={() => handleEventClick(event)}
                    className="p-3 border-l-4 rounded-lg cursor-pointer hover:bg-gray-50 transition"
                    style={{ borderLeftColor: event.color }}
                  >
                    <p className="font-semibold text-gray-900 text-sm">{event.title}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {new Date(event.start_time).toLocaleDateString()} at{' '}
                      {new Date(event.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">{event.category}</p>
                  </div>
                ))}
              {events.filter(e => new Date(e.start_time) >= new Date()).length === 0 && (
                <p className="text-gray-500 text-center py-8">No upcoming events</p>
              )}
            </div>
          </div>
        </div>
      </main>

      <EventModal
        isOpen={modalOpen}
        event={selectedEvent}
        initialDate={selectedDate}
        onClose={() => {
          setModalOpen(false);
          setSelectedEvent(undefined);
          setSelectedDate(undefined);
        }}
        onSave={handleSaveEvent}
        onDelete={selectedEvent ? handleDeleteEvent : undefined}
        loading={saveLoading}
      />
    </div>
  );
}
