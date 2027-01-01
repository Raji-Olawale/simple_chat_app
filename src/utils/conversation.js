function isParticipant(conversation, userId) {
  return conversation.participants.some((participant) => {
    const id = participant._id || participant;
    return id.toString() === userId.toString();
  });
}

function isAdministrator(conversation, userId) {
  return conversation.administrators.some((administrator) => {
    const id = administrator._id || administrator;
    return id.toString() === userId.toString();
  }) || conversation.creator.toString() === userId.toString();
}

module.exports = { isParticipant, isAdministrator };
