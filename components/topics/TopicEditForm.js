"use client";
import KnowledgeAspect from './KnowledgeAspect';

const TopicEditForm = ({ editData, setEditData, isUpdating, onSave, onCancel }) => (
  <div className="space-y-4">
    <div>
      <label className="block text-white mb-1">Topic Name</label>
      <input
        type="text"
        value={editData.name}
        onChange={(e) => setEditData({ ...editData, name: e.target.value })}
        className="w-full p-2 rounded-lg bg-black-3 border border-theme text-white"
        required
      />
    </div>

    <div>
      <label className="block text-white mb-1">Description</label>
      <textarea
        value={editData.description}
        onChange={(e) => setEditData({ ...editData, description: e.target.value })}
        className="w-full p-2 rounded-lg bg-black-3 border border-theme text-white"
        rows="3"
      />
    </div>

    <div>
      <label className="block text-white mb-1">Learning Status</label>
      <select
        value={editData.status}
        onChange={(e) => setEditData({ ...editData, status: e.target.value })}
        className="w-full p-2 rounded-lg bg-black-3 border border-theme text-white"
      >
        <option value="not_started">Not Started</option>
        <option value="in_progress">In Progress</option>
        <option value="reviewing">Reviewing</option>
        <option value="mastered">Mastered</option>
      </select>
    </div>

    <div>
      <label className="block text-white mb-1">Target End Date (Optional)</label>
      <input
        type="date"
        value={editData.end_date}
        onChange={(e) => setEditData({ ...editData, end_date: e.target.value })}
        className="w-full p-2 rounded-lg bg-black-3 border border-theme text-white"
      />
    </div>

    <div>
      <label className="block text-white mb-1">Knowledge Assessment</label>
      <div className="space-y-4 mt-2">
        <KnowledgeAspect
          label="Theoretical Understanding"
          value={editData.theoretical}
          onChange={(value) => setEditData({ ...editData, theoretical: value })}
        />
        <KnowledgeAspect
          label="Practical Application"
          value={editData.practical}
          onChange={(value) => setEditData({ ...editData, practical: value })}
        />
        <KnowledgeAspect
          label="Problem-Solving Ability"
          value={editData.problem_solving}
          onChange={(value) => setEditData({ ...editData, problem_solving: value })}
        />
        <KnowledgeAspect
          label="Recent Practice"
          value={editData.recent_practice}
          onChange={(value) => setEditData({ ...editData, recent_practice: value })}
        />
      </div>
    </div>

    <div>
      <label className="block text-white mb-1">Notes</label>
      <textarea
        value={editData.notes}
        onChange={(e) => setEditData({ ...editData, notes: e.target.value })}
        className="w-full p-2 rounded-lg bg-black-3 border border-theme text-white"
        rows="3"
        placeholder="Add any notes about this topic..."
      />
    </div>

    <div className="flex gap-2">
      <button
        onClick={onSave}
        disabled={isUpdating}
        className={`flex-1 bg-pink text-white py-2 rounded-lg transition-colors ${isUpdating ? 'opacity-50 cursor-not-allowed' : 'hover:bg-pink/80'}`}
      >
        {isUpdating ? 'Saving...' : 'Save Changes'}
      </button>
      <button
        onClick={onCancel}
        disabled={isUpdating}
        className={`flex-1 bg-black-3 text-white py-2 rounded-lg transition-colors ${isUpdating ? 'opacity-50 cursor-not-allowed' : 'hover:bg-black-4'}`}
      >
        Cancel
      </button>
    </div>
  </div>
);

export default TopicEditForm;