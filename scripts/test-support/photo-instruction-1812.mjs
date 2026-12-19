// 0d847b7f7 added this exact instruction to the reference header.
// Keep the historical expectation byte-for-byte everywhere else.
export function withPhotoInstruction(prompt, count) {
  if (!count) return prompt
  const owner=count===1 ? 'Use the photo for its subject only.' :
    'Keep each photo paired with its own subject, even when positions reverse. Never assign identity by screen position. Never blend faces or exchange markings.'
  const note=owner+' On re-entry, match the original face, markings and scale. Follow scripted changes. Do not add anyone to an empty shot.'
  return prompt.replace('\n',' '+note+'\n')
}
