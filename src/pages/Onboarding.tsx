import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useStore } from '../store/useStore';
import { db } from '../db/db';
import { syncProfileToCloud, findProfileByUsername } from '../lib/sync';
import { hashPassword } from '../lib/password';
import type { UserProfile } from '../types';
import JalaliDatePicker from '../components/ui/JalaliDatePicker';
import Mascot from '../components/ui/Mascot';

const AVATARS = ['🦁', '🐯', '🐸', '🐧', '🦊', '🐼'];

const Onboarding: React.FC = () => {
  const navigate = useNavigate();
  const setCurrentUser = useStore((s) => s.setCurrentUser);

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [birthDate, setBirthDate] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(AVATARS[0]);
  const [errors, setErrors] = useState<{ name?: string; username?: string; password?: string }>({});
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const validate = () => {
    const errs: { name?: string; username?: string; password?: string } = {};
    if (!name.trim()) errs.name = 'نام الزامی است';
    if (!username.trim()) errs.username = 'نام کاربری الزامی است';
    else if (!/^[\p{L}\p{N}_.]{4,32}$/u.test(username.trim())) errs.username = 'نام کاربری فقط می‌تواند حرف، عدد، _ و . باشد (بدون فاصله، حداقل ۴ و حداکثر ۳۲ کاراکتر)';
    if (!password || password.length < 4) errs.password = 'رمز عبور باید حداقل ۴ کاراکتر باشه';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    setSubmitError('');
    try {
      // Usernames are normalized to lowercase at write time so lookups are
      // effectively case-insensitive without needing `ilike`/`lower()` in
      // every query. The uniqueness check below still uses a case-insensitive
      // comparison (`ilike` / Dexie `equalsIgnoreCase`) to also catch
      // legacy rows created before this normalization that may still have
      // mixed-case usernames stored (e.g. an existing "Saman" row would
      // otherwise not collide with a new "saman" signup).
      const normalizedUsername = username.trim().toLowerCase();

      // Check username uniqueness in Supabase
      if (navigator.onLine) {
        // Direct `profiles` selects are blocked by RLS (only the caller's own row is
        // visible), so this check used to always pass and allowed duplicate usernames.
        // get_login_profile is a SECURITY DEFINER RPC that sees every row.
        const data = await findProfileByUsername(normalizedUsername);
        if (data) {
          setErrors({ username: 'این نام کاربری قبلاً گرفته شده' });
          setLoading(false);
          return;
        }
      } else {
        const existing = await db.profiles.where('username').equalsIgnoreCase(normalizedUsername).first();
        if (existing) {
          setErrors({ username: 'این نام کاربری قبلاً گرفته شده' });
          setLoading(false);
          return;
        }
      }

      const passwordHash = await hashPassword(password);
      const profile: UserProfile = {
        id: crypto.randomUUID(),
        name: name.trim(),
        username: normalizedUsername,
        birthDate: birthDate || undefined,
        schoolName: schoolName.trim() || undefined,
        phone: phone.trim() || undefined,
        avatarUrl: selectedAvatar,
        joinedAt: new Date().toISOString(),
        diamonds: 0,
        streakDays: 0,
        lastActiveDate: undefined,
        totalScore: 0,
        passwordHash,
      };
      await db.profiles.add(profile);
      setCurrentUser(profile);
      syncProfileToCloud(profile).catch((e) => console.error('[sync] onboarding sync failed', e));
      navigate('/home');
    } catch (err) {
      console.error('[onboarding] signup failed', err);
      setSubmitError('ثبت‌نام انجام نشد. اینترنت را بررسی کن و دوباره امتحان کن');
      setLoading(false);
    }
  };

  return (
    <div dir="rtl" className="min-h-full flex flex-col items-center justify-center px-5 py-10">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <div className="mb-3 flex justify-center"><Mascot size={110} expression="happy" /></div>
          <h1 className="text-3xl font-extrabold text-violet-700">به تیچی خوش اومدی!</h1>
          <p className="text-gray-500 mt-2">بیا باهم آشنا بشیم</p>
        </div>

        <form onSubmit={handleSubmit} className="card flex flex-col gap-5">
          {/* Avatar picker */}
          <div>
            <label className="block text-gray-700 font-bold mb-2 text-sm">آواتار خودت رو انتخاب کن</label>
            <div className="grid grid-cols-6 gap-2">
              {AVATARS.map((av) => (
                <button
                  key={av}
                  type="button"
                  onClick={() => setSelectedAvatar(av)}
                  className={`text-3xl w-12 h-12 rounded-2xl flex items-center justify-center transition-all
                    ${selectedAvatar === av
                      ? 'bg-violet-200 ring-2 ring-violet-500 scale-110'
                      : 'bg-gray-100 hover:bg-violet-50'
                    }`}
                >
                  {av}
                </button>
              ))}
            </div>
          </div>

          {/* Name */}
          <div>
            <label className="block text-gray-700 font-bold mb-1 text-sm">
              اسمت چیه؟ <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثلاً: علی"
              className="w-full border-2 border-gray-200 rounded-2xl px-4 py-3 text-lg
                         focus:outline-none focus:border-violet-500 transition-colors"
              autoComplete="off"
            />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
          </div>

          {/* Username */}
          <div>
            <label className="block text-gray-700 font-bold mb-1 text-sm">
              نام کاربری <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="مثلاً: ali123"
              className="w-full border-2 border-gray-200 rounded-2xl px-4 py-3 text-lg
                         focus:outline-none focus:border-violet-500 transition-colors"
              dir="ltr"
              autoComplete="off"
            />
            {errors.username && <p className="text-red-500 text-xs mt-1">{errors.username}</p>}
          </div>

          {/* Password */}
          <div>
            <label className="block text-gray-700 font-bold mb-1 text-sm">
              رمز عبور <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="یک رمز عبور انتخاب کن"
                className="w-full border-2 border-gray-200 rounded-2xl px-4 py-3 pl-11 text-lg
                           focus:outline-none focus:border-violet-500 transition-colors"
                dir="ltr"
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'مخفی کردن رمز عبور' : 'نمایش رمز عبور'}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-xl text-gray-400 hover:text-gray-600"
              >
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>
            {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
          </div>

          {/* Birth date */}
          <div>
            <label className="block text-gray-700 font-bold mb-1 text-sm">تاریخ تولد (اختیاری)</label>
            <JalaliDatePicker value={birthDate} onChange={(iso) => setBirthDate(iso)} />
          </div>

          {/* School and phone: both optional */}
          <div>
            <label className="block text-gray-700 font-bold mb-1 text-sm">نام مدرسه (اختیاری)</label>
            <input
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              maxLength={100}
              className="w-full border-2 border-gray-200 rounded-2xl px-4 py-3 text-lg
                         focus:outline-none focus:border-violet-500 transition-colors"
              autoComplete="off"
            />
          </div>
          <div>
            <label className="block text-gray-700 font-bold mb-1 text-sm">شماره تلفن (اختیاری)</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              maxLength={20}
              placeholder="09123456789"
              className="w-full border-2 border-gray-200 rounded-2xl px-4 py-3 text-lg
                         focus:outline-none focus:border-violet-500 transition-colors"
              dir="ltr"
              autoComplete="tel"
            />
          </div>

          {submitError && <p className="text-red-500 text-sm text-center">{submitError}</p>}

          <motion.button
            type="submit"
            disabled={loading}
            whileTap={{ scale: 0.96 }}
            className="btn-primary w-full mt-2"
          >
            {loading ? 'در حال ذخیره...' : 'بزن بریم! 🚀'}
          </motion.button>

          <Link
            to="/login"
            className="text-center text-violet-600 font-bold text-sm mt-1 hover:underline"
          >
            قبلاً ثبت‌نام کرده‌ام / ورود
          </Link>
        </form>
      </motion.div>
    </div>
  );
};

export default Onboarding;
