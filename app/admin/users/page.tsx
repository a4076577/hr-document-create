"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { Trash2, Key, Plus, User, RefreshCw, X } from "lucide-react";
import axios from "axios";

export default function UserManagement() {
  const router = useRouter();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);

  // Forms
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'user' });
  const [newPassword, setNewPassword] = useState('');

  // Fetch Users
  const fetchUsers = async () => {
    try {
      const res = await axios.get('/api/users');
      setUsers(res.data);
    } catch (err) { console.error(err); } 
    finally { setLoading(false); }
  };

  useEffect(() => {
    // Basic protection: Ensure user is logged in (simplified check)
    const userEmail = localStorage.getItem('userEmail');
    if (!userEmail) {
        router.push('/login');
        return;
    }
    fetchUsers();
  }, []);

  // Handlers
  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
        await axios.post('/api/users', newUser);
        alert('User added successfully');
        setShowAddModal(false);
        setNewUser({ name: '', email: '', password: '', role: 'user' });
        fetchUsers();
    } catch (err: any) {
        alert(err.response?.data?.error || 'Failed to add user');
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Are you sure you want to delete ${name}?`)) return;
    try {
        await axios.delete(`/api/users?id=${id}`);
        fetchUsers();
    } catch (err) { alert('Failed to delete user'); }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    try {
        await axios.put('/api/users', { id: selectedUser.id, password: newPassword });
        alert('Password updated successfully');
        setShowPasswordModal(false);
        setNewPassword('');
        setSelectedUser(null);
    } catch (err) { alert('Failed to update password'); }
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <Navbar user="Admin" />
      <main className="max-w-6xl mx-auto px-4 py-8">
        
        <div className="flex justify-between items-center mb-8">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
                <p className="text-gray-500 text-sm">Manage system access and credentials</p>
            </div>
            <button 
                onClick={() => setShowAddModal(true)}
                className="bg-[#F59B05] text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-[#d48604] transition shadow-sm"
            >
                <Plus size={18}/> Add User
            </button>
        </div>

        <div className="bg-white rounded-lg shadow border overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase">User</th>
                        <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase">Role</th>
                        <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase">Created At</th>
                        <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                    {loading ? (
                        <tr><td colSpan={4} className="p-8 text-center text-gray-500">Loading users...</td></tr>
                    ) : users.length === 0 ? (
                         <tr><td colSpan={4} className="p-8 text-center text-gray-500">No users found in database.</td></tr>
                    ) : (
                        users.map(user => (
                            <tr key={user.id} className="hover:bg-gray-50">
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-gray-600">
                                            <User size={16}/>
                                        </div>
                                        <div>
                                            <div className="font-medium text-gray-900">{user.name}</div>
                                            <div className="text-xs text-gray-500">{user.email}</div>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${user.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-700'}`}>
                                        {user.role}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-500">
                                    {new Date(user.created_at).toLocaleDateString()}
                                </td>
                                <td className="px-6 py-4 text-right flex justify-end gap-2">
                                    <button 
                                        onClick={() => { setSelectedUser(user); setShowPasswordModal(true); }}
                                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded" title="Change Password">
                                        <Key size={16}/>
                                    </button>
                                    <button 
                                        onClick={() => handleDelete(user.id, user.name)}
                                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded" title="Delete User">
                                        <Trash2 size={16}/>
                                    </button>
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
      </main>

      {/* ADD USER MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-bold text-gray-800">Add New User</h3>
                    <button onClick={() => setShowAddModal(false)}><X className="text-gray-400 hover:text-gray-600"/></button>
                </div>
                <form onSubmit={handleAddUser} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                        <input required value={newUser.name} onChange={e => setNewUser({...newUser, name: e.target.value})} className="w-full p-2 border rounded"/>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                        <input required type="email" value={newUser.email} onChange={e => setNewUser({...newUser, email: e.target.value})} className="w-full p-2 border rounded"/>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                        <input required type="password" value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} className="w-full p-2 border rounded"/>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                        <select value={newUser.role} onChange={e => setNewUser({...newUser, role: e.target.value})} className="w-full p-2 border rounded">
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                        </select>
                    </div>
                    <button type="submit" className="w-full bg-[#F59B05] text-white py-2 rounded font-bold hover:bg-[#d48604] mt-2">Create User</button>
                </form>
            </div>
        </div>
      )}

      {/* CHANGE PASSWORD MODAL */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
                 <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-bold text-gray-800">Change Password</h3>
                    <button onClick={() => { setShowPasswordModal(false); setSelectedUser(null); }}><X className="text-gray-400 hover:text-gray-600"/></button>
                </div>
                <div className="mb-4 text-sm text-gray-600">
                    Update password for <strong>{selectedUser?.name}</strong> ({selectedUser?.email})
                </div>
                <form onSubmit={handleChangePassword} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                        <input required type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} className="w-full p-2 border rounded"/>
                    </div>
                    <button type="submit" className="w-full bg-gray-900 text-white py-2 rounded font-bold hover:bg-black mt-2">Update Password</button>
                </form>
            </div>
        </div>
      )}
    </div>
  );
}