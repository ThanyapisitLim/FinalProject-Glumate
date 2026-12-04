/** Doctor dashboard calls. The doctor's session is its own HttpOnly cookie (glumate_doctor). */
import { request } from "./api";

export type Doctor = { id: string; name: string; email: string };
export type DoctorPatient = {
  id: string;
  hn: string;
  phone: string;
  name: string | null;
  registeredAt: string | null;
  lineLinkedAt: string | null;
};
export type LinkRequest = {
  patientId: string;
  hn: string;
  patientName: string | null;
  lineName: string;
  linePicture: string | null;
  code: string;
  ref: string;
  /** ISO timestamp */
  expiresAt: string;
};

export const doctorLogin = (email: string, password: string) =>
  request<Doctor>("POST", "/doctor/login", { email, password });
export const doctorLogout = () => request<null>("POST", "/doctor/logout");
export const getDoctorMe = () => request<Doctor>("GET", "/doctor/me");
export const getDoctorPatients = () => request<DoctorPatient[]>("GET", "/doctor/patients");
export const getLinkRequests = () => request<LinkRequest[]>("GET", "/doctor/link-requests");
export const unlinkPatientLine = (patientId: string) =>
  request<null>("DELETE", `/doctor/patients/${patientId}/line`);
