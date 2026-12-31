"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { ShieldAlert, Plus, Trash2, Home, Link as LinkIcon, Pencil, X, Crop, LogOut, Lock } from "lucide-react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import Cropper from "react-easy-crop";
import AdminPotdManager from "@/components/AdminPotdManager";

export default function AdminPage() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  // Login Form State
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  // ==========================================
  // TIMELINE STATE
  // ==========================================
  const [events, setEvents] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [externalLink, setExternalLink] = useState("");
  const [albumLink, setAlbumLink] = useState("");
  const [isPast, setIsPast] = useState(false);

  // ==========================================
  // CROPPER STATE
  // ==========================================
  const [members, setMembers] = useState<any[]>([]);
  const [selectedMember, setSelectedMember] = useState<any | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [croppedArea, setCroppedArea] = useState<any>(null);

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        setIsAdmin(true);
        await Promise.all([fetchEvents(), fetchMembers()]);
      }
      setLoading(false);
    };

    checkSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAdmin(!!session);
      if (session) {
        fetchEvents();
        fetchMembers();
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setLoginError("Invalid admin credentials.");
    } else {
      setPassword("");
    }
    setLoggingIn(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setIsAdmin(false);
  };

  // ==========================================
  // TIMELINE LOGIC
  // ==========================================
  const fetchEvents = async () => {
    const { data } = await supabase.from("events").select("*").order("event_date", { ascending: false });
    if (data) setEvents(data);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title,
      event_date: date,
      is_past_event: isPast,
      external_link: externalLink.trim() === "" ? null : externalLink.trim(),
      album_link: albumLink.trim() === "" ? null : albumLink.trim(),
    };

    if (editingId) {
      const { error } = await supabase.from("events").update(payload).eq("id", editingId);
      if (!error) resetForm();
    } else {
      const { error } = await supabase.from("events").insert([payload]);
      if (!error) resetForm();
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setDate("");
    setExternalLink("");
    setAlbumLink("");
    setIsPast(false);
    fetchEvents();
  };

  const handleEditClick = (event: any) => {
    setEditingId(event.id);
    setTitle(event.title);
    setDate(event.event_date);
    setExternalLink(event.external_link || "");
    setAlbumLink(event.album_link || "");
    setIsPast(event.is_past_event);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteEvent = async (id: string) => {
    const confirmDelete = window.confirm("Are you sure you want to delete this operation?");
    if (confirmDelete) {
      await supabase.from("events").delete().eq("id", id);
      if (editingId === id) resetForm();
      else fetchEvents();
    }
  };

  // ==========================================
  // CROPPER LOGIC
  // ==========================================
  const fetchMembers = async () => {
    const { data } = await supabase.from("members").select("*");
    if (data) setMembers(data);
  };

  const getFormattedImageName = (name: string) => {
    return name.trim().toLowerCase().replace(/\s+/g, "_");
  };

  const handleSelectMember = (memberId: string) => {
    const member = members.find((m) => m.id === memberId);
    if (member) {
      setSelectedMember(member);
      setImageSrc(`/crew/${getFormattedImageName(member.name)}.jpeg`);
      setCrop({ x: member.crop_x ?? 0, y: member.crop_y ?? 0 });
      setZoom(member.crop_zoom || 1);
    }
  };

  const onCropComplete = useCallback((croppedAreaPercentage: any) => {
    setCroppedArea(croppedAreaPercentage);
  }, []);

  const handleSaveCrop = async () => {
    if (!selectedMember || !croppedArea) return;

    const { error } = await supabase
      .from("members")
      .update({
        crop_x: crop.x,
        crop_y: crop.y,
        crop_zoom: zoom,
        crop_area_x: croppedArea.x,
        crop_area_y: croppedArea.y,
        crop_area_width: croppedArea.width,
        crop_area_height: croppedArea.height,
      })
      .eq("id", selectedMember.id);

    if (!error) {
      alert("Crop settings saved! Go to the Gallery tab to see the update.");
      fetchMembers();
    } else {
      alert("Error saving crop settings.");
    }
  };

  // ==========================================
  // RENDER
  // ==========================================
  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
        Verifying credentials...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-[#ededed] flex items-center justify-center px-6">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md bg-gray-900/50 border border-gray-800 rounded-xl p-8 space-y-6"
        >
          <div className="text-center space-y-2">
            <Lock size={36} className="mx-auto text-red-500" />
            <h1 className="text-2xl font-bold">ACPC Admin Login</h1>
            <p className="text-sm text-gray-400">Authorized personnel only.</p>
          </div>

          <div className="space-y-4">
            <input
              required
              type="email"
              placeholder="Admin Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-black border border-gray-700 rounded-lg px-4 py-2.5 text-sm outline-none focus:border-red-500"
            />
            <input
              required
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-black border border-gray-700 rounded-lg px-4 py-2.5 text-sm outline-none focus:border-red-500"
            />
          </div>

          {loginError && <p className="text-sm text-red-400 text-center">{loginError}</p>}

          <button
            type="submit"
            disabled={loggingIn}
            className="w-full bg-red-600 hover:bg-red-700 disabled:bg-red-800 text-white py-2.5 rounded-lg font-medium transition-colors"
          >
            {loggingIn ? "Authenticating..." : "Sign In"}
          </button>

          <div className="text-center">
            <Link href="/" className="text-xs text-gray-500 hover:text-gray-300">
              ← Return Home
            </Link>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#ededed] font-sans pb-24">
      <nav className="border-b border-gray-800/50 p-4 flex justify-between items-center bg-red-900/10 sticky top-0 z-50 backdrop-blur-md">
        <div className="font-bold flex items-center gap-2 text-red-500">
          <ShieldAlert size={20} /> ACPC Command Center
        </div>
        <div className="flex items-center gap-5">
          <Link href="/" className="flex items-center gap-2 text-sm text-gray-400 hover:text-white">
            <Home size={16} /> Return Home
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 text-sm text-red-400 hover:text-red-300 transition-colors"
          >
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-12 space-y-24">

        {/* SECTION 1: TIMELINE MANAGEMENT */}
        <section>
          <h1 className="text-3xl font-bold mb-8">Timeline Management</h1>

          <motion.form
            onSubmit={handleFormSubmit}
            className={`bg-gray-900/50 border ${editingId ? "border-blue-500" : "border-gray-800"} p-6 rounded-xl mb-12 flex flex-col gap-4 transition-colors`}
          >
            <div className="flex justify-between items-center mb-2">
              <h2 className={`font-bold ${editingId ? "text-blue-400" : "text-gray-300"}`}>
                {editingId ? "Edit Operation" : "Create New Operation"}
              </h2>
              {editingId && (
                <button type="button" onClick={resetForm} className="text-gray-400 hover:text-white flex items-center gap-1 text-sm">
                  <X size={16} /> Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
              <div className="space-y-2">
                <label className="text-xs text-gray-400">Operation Title</label>
                <input
                  required
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-black border border-gray-700 rounded-lg px-4 py-2 outline-none focus:border-red-500"
                  placeholder="e.g., Cyber Cup 6.0"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs text-gray-400">Official Website Link (Optional)</label>
                <input
                  type="url"
                  value={externalLink}
                  onChange={(e) => setExternalLink(e.target.value)}
                  className="w-full bg-black border border-gray-700 rounded-lg px-4 py-2 outline-none focus:border-red-500"
                  placeholder="https://..."
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs text-gray-400">Photos & Videos Link (Optional)</label>
                <input
                  type="text"
                  value={albumLink}
                  onChange={(e) => setAlbumLink(e.target.value)}
                  className="w-full bg-black border border-gray-700 rounded-lg px-4 py-2 outline-none focus:border-red-500"
                  placeholder="/events/zombie-apocalypse"
                />
              </div>
            </div>

            <div className="flex flex-col md:flex-row gap-4 items-end w-full mt-2">
              <div className="w-full md:w-48 space-y-2">
                <label className="text-xs text-gray-400">Date</label>
                <input
                  required
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-black border border-gray-700 rounded-lg px-4 py-2 outline-none focus:border-red-500"
                />
              </div>

              <div className="flex items-center gap-2 mb-2 flex-1">
                <input
                  type="checkbox"
                  id="past"
                  checked={isPast}
                  onChange={(e) => setIsPast(e.target.checked)}
                  className="accent-red-500 w-4 h-4"
                />
                <label htmlFor="past" className="text-sm">Past Event?</label>
              </div>

              <button
                type="submit"
                className={`${editingId ? "bg-blue-600 hover:bg-blue-700" : "bg-red-600 hover:bg-red-700"} px-6 py-2.5 rounded-lg flex items-center gap-2 font-medium transition-colors`}
              >
                {editingId ? <Pencil size={18} /> : <Plus size={18} />}
                {editingId ? "Update" : "Add"}
              </button>
            </div>
          </motion.form>

          <div className="space-y-4">
            <h2 className="text-xl font-bold mb-4 border-b border-gray-800 pb-2">Current Operations</h2>
            {events.map((event) => (
              <div
                key={event.id}
                className={`flex justify-between items-center bg-black border ${editingId === event.id ? "border-blue-500/50" : "border-gray-800"} p-4 rounded-lg`}
              >
                <div>
                  <h3 className="font-semibold flex items-center gap-2">
                    {event.title}
                    {(event.external_link || event.album_link) && <LinkIcon size={14} className="text-blue-500" />}
                  </h3>
                  <p className="text-xs text-gray-500">
                    {event.event_date} • {event.is_past_event ? "Past" : "Upcoming"}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => handleEditClick(event)}
                    className="text-gray-500 hover:text-blue-400 transition-colors"
                    title="Edit Event"
                  >
                    <Pencil size={18} />
                  </button>
                  <button
                    onClick={() => handleDeleteEvent(event.id)}
                    className="text-gray-500 hover:text-red-500 transition-colors"
                    title="Delete Event"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 2: PROFILE IMAGE ALIGNMENT */}
        <section>
          <h1 className="text-3xl font-bold mb-8 border-t border-gray-800 pt-12">Profile Image Alignment</h1>

          <div className="bg-gray-900/50 border border-gray-800 p-6 rounded-xl">
            <label className="text-sm text-gray-400 block mb-2">Select a Member to Align Photo</label>
            <select
              className="w-full bg-black border border-gray-700 rounded-lg px-4 py-2 outline-none focus:border-red-500 mb-6"
              onChange={(e) => handleSelectMember(e.target.value)}
              defaultValue=""
            >
              <option value="" disabled>Select Member...</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.role})
                </option>
              ))}
            </select>

            {selectedMember && imageSrc && (
              <div className="space-y-6">
                <p className="text-sm text-gray-400 mb-2">Drag the image to adjust position. Use the slider to zoom.</p>

                <div className="relative w-full h-[400px] bg-black rounded-lg overflow-hidden border border-gray-700">
                  <Cropper
                    image={imageSrc}
                    crop={crop}
                    zoom={zoom}
                    aspect={1}
                    onCropChange={setCrop}
                    onZoomChange={setZoom}
                    onCropComplete={onCropComplete}
                  />
                </div>

                <div>
                  <label className="text-sm text-gray-400 block mb-2">Zoom Level ({zoom.toFixed(2)}x)</label>
                  <input
                    type="range"
                    value={zoom}
                    min={1}
                    max={3}
                    step={0.1}
                    aria-labelledby="Zoom"
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="w-full accent-red-500"
                  />
                </div>

                <button
                  onClick={handleSaveCrop}
                  className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
                >
                  <Crop size={18} /> Save Alignment
                </button>
              </div>
            )}
          </div>
        </section>

        {/* SECTION 3: LEETCODE POTD MANAGEMENT */}
        <div className="border-t border-gray-800 pt-12">
          <AdminPotdManager />
        </div>

      </main>
    </div>
  );
}
